import crypto from 'node:crypto';
import type {
  CardMemoryState,
  StageTestAnswerRecord,
  StageTestQuestion,
  StageTestResult,
  StageTestSession,
  Track,
  WordEntry,
} from './types';
import type { WordSpiritDB } from './db';
import { computeWeaknessWeight, scheduleCardReview } from './fsrs';
import { normalizeSpelling } from './spellingDiff';
import { buildQuizCardFields, pickQuestionTypeForTrack } from './sessionEngine';

/**
 * Weighted sampling without replacement that balances FSRS weakness with
 * coverage spread so tests don't exclusively pick missed words.
 */
function sampleWeightedSpread<T>(
  items: T[],
  getWeight: (item: T) => number,
  count: number
): T[] {
  if (items.length <= count) return [...items];

  // Blend 65% weakness-weighted picks + 35% uniform spread picks for coverage
  const weightedCount = Math.ceil(count * 0.65);
  const pool = [...items];
  const chosen: T[] = [];

  for (let i = 0; i < weightedCount && pool.length > 0; i++) {
    const weights = pool.map(getWeight);
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    let pickIdx = 0;
    for (let j = 0; j < pool.length; j++) {
      r -= weights[j];
      if (r <= 0) {
        pickIdx = j;
        break;
      }
    }
    chosen.push(pool.splice(pickIdx, 1)[0]);
  }

  // Remaining slots sampled uniformly across the rest of the stage
  while (chosen.length < count && pool.length > 0) {
    const idx = Math.floor(Math.random() * pool.length);
    chosen.push(pool.splice(idx, 1)[0]);
  }

  return chosen;
}

export class StageTestEngine {
  private activeTests = new Map<string, StageTestSession>();

  constructor(private db: WordSpiritDB) {}

  isStageTestUnlocked(scenarioId: string, track: Track, stageIndex: number): boolean {
    const stageWords = this.db.getStageWords(scenarioId, stageIndex);
    if (stageWords.length === 0) return false;
    const memories = this.db.getCardMemoriesForScenario(scenarioId, track);
    const introduced = stageWords.filter((w) => memories.has(w.wordId)).length;
    return introduced >= stageWords.length;
  }

  /**
   * PRD 4.4:
   * - Unlocked once all 30 words of current stage are introduced on that track
   * - 20 questions: 14 current stage (70%) + 6 prior review (30%)
   * - Pass threshold: current stage >= 12/14 (80%+) AND prior review >= 4/6 (60%+)
   * - Stage 1 (no prior stages yet): 14 core + 6 earlier-introduced reinforcement questions from Stage 1
   */
  startStageTest(scenarioId: string, track: Track, stageIndex: number): StageTestSession {
    if (!this.isStageTestUnlocked(scenarioId, track, stageIndex)) {
      throw new Error(`第 ${stageIndex} 阶段尚未学完全部 30 词，暂未开放阶段测试。`);
    }

    const allScenarioWords = this.db.getAllScenarioWords(scenarioId);
    const currentStageWords = this.db.getStageWords(scenarioId, stageIndex);
    const memories = this.db.getCardMemoriesForScenario(scenarioId, track);
    const nowMs = Date.now();

    const currentTarget = Math.min(14, currentStageWords.length);
    const currentSelected = sampleWeightedSpread(
      currentStageWords,
      (w) => computeWeaknessWeight(memories.get(w.wordId), nowMs),
      currentTarget
    );
    const currentSelectedIds = new Set(currentSelected.map((w) => w.wordId));

    // Prior stage words (from stages < stageIndex, already introduced on this track)
    let priorSelected: Array<{ word: WordEntry; stageIndex: number }> = [];
    const priorTarget = 6;

    if (stageIndex > 1) {
      const priorPool = allScenarioWords.filter(
        (w) => w.stageIndex < stageIndex && memories.has(w.wordId)
      );
      const sourcePool =
        priorPool.length >= priorTarget
          ? priorPool
          : allScenarioWords.filter((w) => w.stageIndex < stageIndex);

      // Spread across prior stages while prioritizing due & historically weak words
      const picked = sampleWeightedSpread(
        sourcePool,
        (w) => {
          const mem: CardMemoryState | undefined = memories.get(w.wordId);
          return computeWeaknessWeight(mem, nowMs);
        },
        Math.min(priorTarget, sourcePool.length)
      );
      priorSelected = picked.map((w) => ({ word: w, stageIndex: w.stageIndex }));
    } else {
      // Stage 1: fill the 6 review slots from remaining Stage 1 words not in the 14 core picks
      const remainingStage1 = currentStageWords.filter((w) => !currentSelectedIds.has(w.wordId));
      const picked = sampleWeightedSpread(
        remainingStage1,
        (w) => computeWeaknessWeight(memories.get(w.wordId), nowMs),
        Math.min(priorTarget, remainingStage1.length)
      );
      priorSelected = picked.map((w) => ({ word: w, stageIndex: 1 }));
    }

    const rawQuestions: Array<{ word: WordEntry; stageIndex: number; isCurrentStage: boolean }> = [
      ...currentSelected.map((w) => ({ word: w, stageIndex, isCurrentStage: true })),
      ...priorSelected.map((p) => ({
        word: p.word,
        stageIndex: p.stageIndex,
        isCurrentStage: false,
      })),
    ];

    // Interleave shuffled order so user cannot guess which question is current vs review
    const shuffled = rawQuestions.sort(() => Math.random() - 0.5);

    const questions: StageTestQuestion[] = shuffled.map((item, idx) => {
      const qType = pickQuestionTypeForTrack(track, idx);
      return {
        questionIndex: idx,
        wordId: item.word.wordId,
        stageIndex: item.stageIndex,
        isCurrentStage: item.isCurrentStage,
        ...buildQuizCardFields(item.word, allScenarioWords, qType),
      };
    });

    const currentStageTotal = questions.filter((q) => q.isCurrentStage).length;
    const priorStageTotal = questions.filter((q) => !q.isCurrentStage).length;
    const currentStageRequired = Math.ceil(currentStageTotal * 0.8); // 12/14
    const priorStageRequired = Math.ceil(priorStageTotal * 0.6); // 4/6

    const settings = this.db.getSettings();
    const testId = `test_${crypto.randomUUID().slice(0, 8)}`;
    const session: StageTestSession = {
      testId,
      scenarioId,
      track,
      stageIndex,
      startedAt: new Date().toISOString(),
      questions,
      currentStageTotal,
      priorStageTotal,
      currentStageRequired,
      priorStageRequired,
      proctorOpening: `现在进入第 ${stageIndex} 阶段验收测试（${
        track === 'spelling' ? '带拼写轨道' : '不带拼写轨道'
      }）。共 ${questions.length} 题，不限时。测试过程中${settings.coachName}暂时不给提示，按平时节奏稳稳答就好。`,
    };

    this.activeTests.set(testId, session);
    return session;
  }

  evaluateSingleTestAnswer(
    testId: string,
    questionIndex: number,
    userAnswer: string,
    responseMs: number
  ): StageTestAnswerRecord {
    const test = this.activeTests.get(testId);
    if (!test) {
      throw new Error(`Stage test not found: ${testId}`);
    }
    const q = test.questions[questionIndex];
    if (!q) {
      throw new Error(`Question index out of bounds: ${questionIndex}`);
    }
    const word = this.db.getWordById(q.wordId);
    if (!word) {
      throw new Error(`Word not found: ${q.wordId}`);
    }

    const correct =
      test.track === 'spelling'
        ? normalizeSpelling(userAnswer) === normalizeSpelling(word.word)
        : userAnswer === word.wordId;

    // PRD 4.3 & 4.4: Stage test answers are written back into FSRS as review events!
    // Missed prior words get Rating 'Again' so they immediately return to the review queue.
    const existing = this.db.getCardMemory(word.wordId, test.track);
    const rating = correct ? 'Good' : 'Again';
    const { updated } = scheduleCardReview(existing, word.wordId, test.track, rating, responseMs);
    this.db.upsertCardMemory(updated);

    this.db.insertReviewLog({
      sessionId: testId,
      wordId: word.wordId,
      track: test.track,
      rating,
      responseMs,
      firstTryCorrect: correct,
      usedHintLevel: 0,
      outcome: correct ? 'normal_correct' : 'wrong_final',
      sourceType: 'stage_test',
    });

    return {
      questionIndex,
      wordId: word.wordId,
      isCurrentStage: q.isCurrentStage,
      userAnswer,
      correct,
      responseMs,
    };
  }

  completeStageTest(
    testId: string,
    records: StageTestAnswerRecord[]
  ): StageTestResult {
    const test = this.activeTests.get(testId);
    if (!test) {
      throw new Error(`Stage test not found: ${testId}`);
    }

    let currentCorrect = 0;
    let priorCorrect = 0;
    const missedCurrentWords: StageTestResult['missedCurrentWords'] = [];
    const missedPriorWords: StageTestResult['missedPriorWords'] = [];

    for (const rec of records) {
      const word = this.db.getWordById(rec.wordId);
      if (rec.isCurrentStage) {
        if (rec.correct) {
          currentCorrect += 1;
        } else if (word) {
          missedCurrentWords.push({
            wordId: word.wordId,
            word: word.word,
            meaningShort: word.meaningShort,
            tip: word.mnemonics[0]?.text ?? word.meaningZh,
            userAnswer: rec.userAnswer,
          });
        }
      } else {
        if (rec.correct) {
          priorCorrect += 1;
        } else if (word) {
          missedPriorWords.push({
            wordId: word.wordId,
            word: word.word,
            meaningShort: word.meaningShort,
            returnedToQueue: true,
          });
        }
      }
    }

    // PRD 4.4 Pass line: Current stage >= 12/14 (80%) AND Prior review >= 4/6 (60%)
    // Note: Missed prior words above the 4/6 floor do NOT block unlock and are returned to FSRS review queue.
    const passed =
      currentCorrect >= test.currentStageRequired &&
      priorCorrect >= test.priorStageRequired;

    const allStages = this.db.getStages(test.scenarioId);
    let unlockedNextStage: number | null = null;
    let nextStagePreview: StageTestResult['nextStagePreview'] = null;

    if (passed) {
      const nextStage = allStages.find((s) => s.stageIndex === test.stageIndex + 1);
      if (nextStage) {
        this.db.setUnlockedStage(test.scenarioId, test.track, nextStage.stageIndex);
        unlockedNextStage = nextStage.stageIndex;
        nextStagePreview = {
          stageIndex: nextStage.stageIndex,
          title: nextStage.title,
          difficultyBand: nextStage.difficultyBand,
          readingMaterialNote: nextStage.readingMaterialNote,
        };
      }
    }

    this.db.saveStageTestRecord({
      testId,
      scenarioId: test.scenarioId,
      track: test.track,
      stageIndex: test.stageIndex,
      passed,
      currentCorrect,
      currentTotal: test.currentStageTotal,
      priorCorrect,
      priorTotal: test.priorStageTotal,
      missedWords: [
        ...missedCurrentWords.map((w) => w.wordId),
        ...missedPriorWords.map((w) => w.wordId),
      ],
    });

    const trackLabel = test.track === 'spelling' ? '带拼写轨道' : '不带拼写轨道';
    let coachVerdict: string;
    if (passed) {
      const priorNote =
        missedPriorWords.length > 0
          ? ` 往期复习里有 ${missedPriorWords.length} 个词稍有回生，已经帮你放回日常复习队列，不影响解锁。`
          : '';
      coachVerdict = nextStagePreview
        ? `通过了。第 ${test.stageIndex} 阶段（${trackLabel}）本阶段答对 ${currentCorrect}/${test.currentStageTotal}，复习部分 ${priorCorrect}/${test.priorStageTotal}。下一阶段「${nextStagePreview.title}」（${nextStagePreview.difficultyBand}）已经为你解锁！${priorNote}`
        : `通过了。你在${trackLabel}完成了本内容包当前所有阶段的验收（本阶段 ${currentCorrect}/${test.currentStageTotal}），这批词是真的站稳了。${priorNote}`;
    } else {
      const gap = Math.max(0, test.currentStageRequired - currentCorrect);
      const priorGap = Math.max(0, test.priorStageRequired - priorCorrect);
      const gapParts: string[] = [];
      if (gap > 0) gapParts.push(`本阶段还差 ${gap} 题`);
      if (priorGap > 0) gapParts.push(`往期复习还差 ${priorGap} 题`);
      coachVerdict = `这次差了一点点（${gapParts.join('，')}）。不需要重学整个阶段，下面已经列出了漏掉的词和精简提示，集中过一遍就能马上重考。`;
    }

    this.db.addCoachMemory(
      'daily',
      new Date().toISOString().slice(0, 10),
      passed
        ? `通过了第 ${test.stageIndex} 阶段${trackLabel}测试（${currentCorrect}/${test.currentStageTotal}）。`
        : `参加第 ${test.stageIndex} 阶段${trackLabel}测试暂未通过（${currentCorrect}/${test.currentStageTotal}），已生成错词清单。`
    );

    this.activeTests.delete(testId);

    return {
      testId,
      scenarioId: test.scenarioId,
      track: test.track,
      stageIndex: test.stageIndex,
      passed,
      currentStageCorrect: currentCorrect,
      currentStageTotal: test.currentStageTotal,
      currentStageRequired: test.currentStageRequired,
      priorStageCorrect: priorCorrect,
      priorStageTotal: test.priorStageTotal,
      priorStageRequired: test.priorStageRequired,
      unlockedNextStage,
      nextStagePreview,
      missedCurrentWords,
      missedPriorWords,
      coachVerdict,
    };
  }
}
