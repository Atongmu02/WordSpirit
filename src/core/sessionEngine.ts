import crypto from 'node:crypto';
import type {
  AnswerOutcome,
  CoachStateSnapshot,
  DeepDiveContent,
  QuestionType,
  SessionCardItem,
  SessionState,
  SessionSummary,
  SubmitAnswerInput,
  SubmitAnswerResult,
  Track,
  UserSettings,
  WordEntry,
} from './types';
import type { WordSpiritDB } from './db';
import {
  createInitialIntroducedCard,
  determineFsrsRating,
  scheduleCardReview,
} from './fsrs';
import { analyzeSpellingDiff, normalizeSpelling } from './spellingDiff';
import {
  buildInstantFeedback,
  buildLocalOpeningGreeting,
  consolidateProfileMemory,
  generateSessionStorySummary,
  pregeneratePersonalizedDeepDive,
  type SessionMomentEvent,
} from './coachAgent';

function escapeRegex(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function buildClozeSentence(word: WordEntry): string {
  const ex = word.examples[0]?.en ?? '';
  const lower = word.word.toLowerCase();
  const stem = lower.endsWith('e') && lower.length >= 4 ? lower.slice(0, -1) : lower;
  const re = new RegExp(`\\b(${escapeRegex(lower)}|${escapeRegex(stem)}[a-z]{0,4})\\b`, 'i');
  if (re.test(ex)) {
    return ex.replace(re, '______');
  }
  return `Fill in the word meaning "${word.meaningShort}": ______`;
}

export function buildMaskedWord(word: string): string {
  const letters = word.split('');
  if (letters.length <= 3) {
    return `${letters[0]} ${'_ '.repeat(letters.length - 1).trim()}`;
  }
  return letters
    .map((ch, idx) => {
      if (idx === 0 || idx === letters.length - 1) return ch;
      if (idx % 3 === 0 && letters.length >= 7) return ch;
      return '_';
    })
    .join(' ');
}

function pickDistractors(
  target: WordEntry,
  pool: WordEntry[],
  mode: 'meaning' | 'word',
  count = 3
): Array<{ value: string; label: string; revealWord: string; revealMeaning: string }> {
  const picked: WordEntry[] = [];
  const usedIds = new Set<string>([target.wordId]);
  const n = pool.length;

  // O(1) random sampling so 4,400+ word packs build sessions instantaneously
  let guard = 0;
  while (picked.length < count && usedIds.size < n && guard < count * 20) {
    guard++;
    const candidate = pool[Math.floor(Math.random() * n)];
    if (candidate && !usedIds.has(candidate.wordId)) {
      usedIds.add(candidate.wordId);
      picked.push(candidate);
    }
  }
  if (picked.length < count) {
    for (const candidate of pool) {
      if (picked.length >= count) break;
      if (!usedIds.has(candidate.wordId)) {
        usedIds.add(candidate.wordId);
        picked.push(candidate);
      }
    }
  }

  const options = [target, ...picked].map((w) =>
    mode === 'meaning'
      ? {
          value: w.wordId,
          label: `${w.pos} ${w.meaningShort}`,
          revealWord: w.word,
          revealMeaning: `${w.pos} ${w.meaningShort}`,
        }
      : {
          value: w.wordId,
          label: w.word,
          revealWord: w.word,
          revealMeaning: `${w.pos} ${w.meaningShort}`,
        }
  );
  return options.sort(() => Math.random() - 0.5);
}

export function pickQuestionTypeForTrack(track: Track, index: number): QuestionType {
  if (track === 'recognition') {
    const cycle: QuestionType[] = ['en_to_zh_choice', 'context_cloze', 'audio_to_meaning'];
    return cycle[index % cycle.length];
  }
  const cycle: QuestionType[] = ['zh_to_en_spell', 'dictation_spell', 'letter_completion'];
  return cycle[index % cycle.length];
}

export function buildQuizCardFields(
  word: WordEntry,
  pool: WordEntry[],
  questionType: QuestionType
): {
  questionType: QuestionType;
  choices?: Array<{
    value: string;
    label: string;
    revealWord?: string;
    revealMeaning?: string;
  }>;
  clozeSentence?: string;
  maskedWord?: string;
} {
  if (questionType === 'en_to_zh_choice' || questionType === 'audio_to_meaning') {
    return {
      questionType,
      choices: pickDistractors(word, pool, 'meaning', 3),
    };
  }
  if (questionType === 'context_cloze') {
    return {
      questionType,
      clozeSentence: buildClozeSentence(word),
      choices: pickDistractors(word, pool, 'word', 3),
    };
  }
  if (questionType === 'letter_completion') {
    return {
      questionType,
      maskedWord: buildMaskedWord(word.word),
      clozeSentence: buildClozeSentence(word),
    };
  }
  return {
    questionType,
    clozeSentence: buildClozeSentence(word),
  };
}

function buildDeepDiveForWords(words: WordEntry[], allWords: WordEntry[]): DeepDiveContent | null {
  const withRoot = words.find((w) => w.rootFamily && w.rootFamily.relatedWords.length >= 2);
  if (withRoot && withRoot.rootFamily) {
    return {
      title: `词根家族深潜：${withRoot.rootFamily.root}`,
      focusType: 'root_family',
      anchorWord: withRoot.word,
      summary: `词根 ${withRoot.rootFamily.root} 的核心意象是「${withRoot.rootFamily.meaning}」。把它串成一串，以后遇到同族词就能直接拆出意思。`,
      items: withRoot.rootFamily.relatedWords.map((rw) => ({
        word: rw.word,
        zh: rw.zh,
        note: rw.word === withRoot.word ? '本阶段核心词' : '同源延展词',
      })),
    };
  }

  const withConfusable = words.find((w) => w.confusables && w.confusables.length > 0);
  if (withConfusable && withConfusable.confusables) {
    const items: DeepDiveContent['items'] = [
      {
        word: withConfusable.word,
        zh: withConfusable.meaningShort,
        note: withConfusable.mnemonics[0]?.text ?? '本阶段核心词',
      },
    ];
    for (const c of withConfusable.confusables.slice(0, 2)) {
      const found = allWords.find((x) => x.word.toLowerCase() === c.toLowerCase());
      items.push({
        word: c,
        zh: found?.meaningShort ?? '常见形近/义近易混词',
        note: found?.mnemonics[0]?.text ?? `注意和 ${withConfusable.word} 区分拼写与语境`,
      });
    }
    return {
      title: `易混词辨析：${withConfusable.word} 这一组`,
      focusType: 'confusables',
      anchorWord: withConfusable.word,
      summary: '大脑最容易在“长得很像、意思贴近”的词之间串线，花 20 秒把它们摆在一起对比，之后就能一眼分清。',
      items,
    };
  }

  return null;
}

interface ActiveSessionRuntime {
  state: SessionState;
  moments: SessionMomentEvent[];
  fsrsRecordedItems: Set<string>;
  firstTryCorrectCount: number;
  firstTryTotalCount: number;
  newWordsIntroducedIds: Set<string>;
}

export class SessionEngine {
  private activeSessions = new Map<string, ActiveSessionRuntime>();

  constructor(private db: WordSpiritDB) {}

  buildCoachSnapshot(scenarioId: string, track: Track): CoachStateSnapshot {
    const settings = this.db.getSettings();
    const pack = this.db.getContentPackRecord(scenarioId);
    const progress = this.db.getStageProgress(scenarioId, track);
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const lastStudyIso = this.db.getLastStudyTimestamp();
    const daysSinceLastStudy = lastStudyIso
      ? Math.floor((Date.now() - new Date(lastStudyIso).getTime()) / (1000 * 60 * 60 * 24))
      : 0;

    return {
      coachName: settings.coachName,
      coachIntensity: settings.coachIntensity,
      scenarioName: pack?.manifest.scenarioName ?? scenarioId,
      track,
      stageIndex: progress.unlockedStage,
      todayCompleted: this.db.getTodayCompletedCount(todayPrefix),
      recentDailyNotes: this.db.getCoachMemories('daily', 5).map((m) => m.content),
      recentStruggleWords: this.db.getRecentStruggleWords(track, 5),
      recentBreakthroughWords: [],
      profileTraits: this.db.listProfileTraits(8).map((t) => t.content),
      daysSinceLastStudy,
      flaggedExampleCount: this.db.getFlaggedExampleCount(),
    };
  }

  startSession(
    scenarioId: string,
    track: Track,
    options?: { focusWordIds?: string[]; maxNewWords?: number }
  ): SessionState {
    const settings = this.db.getSettings();
    const progress = this.db.getStageProgress(scenarioId, track);
    const currentStageIndex = progress.unlockedStage;
    const allScenarioWords = this.db.getAllScenarioWords(scenarioId);
    const currentStageWords = this.db.getStageWords(scenarioId, currentStageIndex);
    const memories = this.db.getCardMemoriesForScenario(scenarioId, track);
    const nowIso = new Date().toISOString();

    const items: SessionCardItem[] = [];
    let quizIdx = 0;

    // Special targeted review mode (e.g., after failing a stage test -> review missed words immediately!)
    if (options?.focusWordIds && options.focusWordIds.length > 0) {
      const targetWords = options.focusWordIds
        .map((id) => this.db.getWordById(id))
        .filter((w): w is WordEntry => Boolean(w));

      for (const word of targetWords) {
        items.push({
          itemId: `intro_${word.wordId}_${items.length}`,
          kind: 'new_intro',
          wordId: word.wordId,
          stageIndex: currentStageIndex,
        });
      }
      for (const word of targetWords) {
        const qType = pickQuestionTypeForTrack(track, quizIdx++);
        items.push({
          itemId: `focus_${word.wordId}_${items.length}`,
          kind: 'review',
          wordId: word.wordId,
          stageIndex: currentStageIndex,
          ...buildQuizCardFields(word, allScenarioWords, qType),
        });
      }
    } else {
      // 1. Due review cards from FSRS (unlocked stages)
      const dueCards = this.db
        .getDueCards(scenarioId, track, nowIso)
        .filter((c) => c.stageIndex <= currentStageIndex)
        .slice(0, 25);

      for (const due of dueCards) {
        const word = this.db.getWordById(due.wordId);
        if (!word) continue;
        const qType = pickQuestionTypeForTrack(track, quizIdx++);
        items.push({
          itemId: `rev_${word.wordId}_${items.length}`,
          kind: 'review',
          wordId: word.wordId,
          stageIndex: due.stageIndex,
          ...buildQuizCardFields(word, allScenarioWords, qType),
        });
      }

      // 2. New words from current stage sequentially (default 20 per session)
      const newLimit = options?.maxNewWords ?? settings.newWordsPerSession;
      const unintroduced = currentStageWords.filter((w) => !memories.has(w.wordId)).slice(0, newLimit);

      // Interleave new_intro and new_recall in small batches of 3 so recall happens after a short gap
      const batchSize = 3;
      for (let i = 0; i < unintroduced.length; i += batchSize) {
        const batch = unintroduced.slice(i, i + batchSize);
        for (const word of batch) {
          items.push({
            itemId: `intro_${word.wordId}_${items.length}`,
            kind: 'new_intro',
            wordId: word.wordId,
            stageIndex: currentStageIndex,
          });
        }
        for (const word of batch) {
          const qType = pickQuestionTypeForTrack(track, quizIdx++);
          items.push({
            itemId: `recall_${word.wordId}_${items.length}`,
            kind: 'new_recall',
            wordId: word.wordId,
            stageIndex: currentStageIndex,
            ...buildQuizCardFields(word, allScenarioWords, qType),
          });
        }
      }

      // If no due cards and no new words left in current stage, offer a reinforcement review of weakest words
      if (items.length === 0 && currentStageWords.length > 0) {
        const reinforcement = currentStageWords.slice(0, Math.min(10, currentStageWords.length));
        for (const word of reinforcement) {
          const qType = pickQuestionTypeForTrack(track, quizIdx++);
          items.push({
            itemId: `reinforce_${word.wordId}_${items.length}`,
            kind: 'review',
            wordId: word.wordId,
            stageIndex: currentStageIndex,
            ...buildQuizCardFields(word, allScenarioWords, qType),
          });
        }
      }

      // 3. Insert at most ONE Deep-Dive card mid-session (PRD 5.1 step 4)
      // Prefer an async pre-generated personalized deep-dive card from SQLite if ready (0ms!)
      const sessionWords = items
        .map((it) => this.db.getWordById(it.wordId))
        .filter((w): w is WordEntry => Boolean(w));
      const preparedDeepDive = this.db.consumePreparedDeepDive(scenarioId, track);
      const deepDive = preparedDeepDive ?? buildDeepDiveForWords(sessionWords, allScenarioWords);
      if (deepDive && items.length >= 4) {
        const anchor =
          sessionWords.find((w) => w.word.toLowerCase() === deepDive.anchorWord.toLowerCase()) ??
          sessionWords[0];
        const insertAt = Math.min(items.length - 1, Math.max(2, Math.floor(items.length * 0.55)));
        items.splice(insertAt, 0, {
          itemId: `deep_dive_${anchor.wordId}`,
          kind: 'deep_dive',
          wordId: anchor.wordId,
          stageIndex: currentStageIndex,
          deepDive,
        });
      }
    }

    const sessionId = `sess_${crypto.randomUUID().slice(0, 8)}`;
    const snapshot = this.buildCoachSnapshot(scenarioId, track);
    const openingMessage =
      options?.focusWordIds && options.focusWordIds.length > 0
        ? `先集中把刚才阶段测试里漏掉的 ${options.focusWordIds.length} 个词再磨一遍，弄稳之后就能立刻重考。`
        : buildLocalOpeningGreeting(snapshot);

    const reviewCount = items.filter((i) => i.kind === 'review').length;
    const newWordCount = items.filter((i) => i.kind === 'new_intro').length;

    const state: SessionState = {
      sessionId,
      scenarioId,
      track,
      stageIndex: currentStageIndex,
      startedAt: nowIso,
      items,
      currentIndex: 0,
      completedCount: 0,
      reviewCount,
      newWordCount,
      openingMessage,
    };

    this.activeSessions.set(sessionId, {
      state,
      moments: [],
      fsrsRecordedItems: new Set(),
      firstTryCorrectCount: 0,
      firstTryTotalCount: 0,
      newWordsIntroducedIds: new Set(),
    });

    this.db.saveSessionRecord({
      sessionId,
      scenarioId,
      track,
      stageIndex: currentStageIndex,
      startedAt: nowIso,
      reviewedCount: 0,
      newCount: 0,
      accuracy: 0,
    });

    return state;
  }

  markWordIntroduced(sessionId: string, wordId: string, track: Track): void {
    const existing = this.db.getCardMemory(wordId, track);
    if (!existing) {
      this.db.upsertCardMemory(createInitialIntroducedCard(wordId, track));
    }
    const runtime = this.activeSessions.get(sessionId);
    if (runtime) {
      runtime.newWordsIntroducedIds.add(wordId);
    }
  }

  submitAnswer(input: SubmitAnswerInput): SubmitAnswerResult {
    const word = this.db.getWordById(input.wordId);
    if (!word) {
      throw new Error(`Word not found: ${input.wordId}`);
    }

    const settings = this.db.getSettings();
    const runtime = this.activeSessions.get(input.sessionId);
    const pastStruggleCount = this.db.getWordPastStruggleCount(word.wordId, input.track);
    const isSpellingTrack = input.track === 'spelling';

    let isCorrect = false;
    let spellingDiff = undefined;

    if (input.markUnknown) {
      isCorrect = false;
    } else if (input.selfAssessed) {
      isCorrect = input.selfAssessed === 'know';
    } else if (isSpellingTrack) {
      isCorrect = normalizeSpelling(input.userAnswer) === normalizeSpelling(word.word);
      if (!isCorrect) {
        spellingDiff = analyzeSpellingDiff(word.word, input.userAnswer);
      }
    } else {
      isCorrect = input.userAnswer === word.wordId;
    }

    const isFirstAttempt = input.attemptNumber === 1;
    const alreadyRecordedFsrs = runtime?.fsrsRecordedItems.has(input.itemId) ?? false;

    let outcome: AnswerOutcome;
    let fsrsRatingRecorded: 'Easy' | 'Good' | 'Hard' | 'Again' | null = null;
    let nextDueIntervalDays: number | null = null;
    let revealAnswer = false;
    let allowRetry = false;
    let clueText: string | undefined;

    if (isCorrect) {
      revealAnswer = true;
      if (isFirstAttempt && !alreadyRecordedFsrs) {
        // Record FSRS on first independent attempt
        const recentTimes = this.db.getRecentCorrectResponseTimes(input.track, 40);
        const { rating, isFast, isHesitated } = determineFsrsRating({
          firstTryCorrect: true,
          usedHintLevel: input.usedHintLevel,
          responseMs: input.responseMs,
          recentCorrectTimes: recentTimes,
          track: input.track,
        });

        const existingCard = this.db.getCardMemory(word.wordId, input.track);
        const { updated, scheduledDays } = scheduleCardReview(
          existingCard,
          word.wordId,
          input.track,
          rating,
          input.responseMs
        );
        this.db.upsertCardMemory(updated);

        fsrsRatingRecorded = rating;
        nextDueIntervalDays = scheduledDays;

        if (input.usedHintLevel > 0) {
          outcome = 'hint_correct';
        } else if (isFast) {
          outcome = 'fast_correct';
        } else if (isHesitated) {
          outcome = 'hesitated_correct';
        } else {
          outcome = 'normal_correct';
        }

        this.db.insertReviewLog({
          sessionId: input.sessionId,
          wordId: word.wordId,
          track: input.track,
          rating,
          responseMs: input.responseMs,
          firstTryCorrect: true,
          usedHintLevel: input.usedHintLevel,
          outcome,
          sourceType: 'session',
        });

        if (runtime) {
          runtime.fsrsRecordedItems.add(input.itemId);
          runtime.firstTryCorrectCount += 1;
          runtime.firstTryTotalCount += 1;
          runtime.moments.push({
            word: word.word,
            meaningShort: word.meaningShort,
            outcome,
            pastStruggleCount,
            responseMs: input.responseMs,
          });
        }
      } else {
        // PRD 4.1: Retry after error/hint is part of learning step, does NOT record another FSRS success!
        outcome = 'self_corrected';
        if (runtime) {
          runtime.moments.push({
            word: word.word,
            meaningShort: word.meaningShort,
            outcome,
            pastStruggleCount,
            responseMs: input.responseMs,
          });
        }
      }
    } else if (input.markUnknown) {
      // User explicitly clicked "不认识" (e.g. during blind listening):
      // Immediately record FSRS 'Again' into memory bank and reveal the word cleanly!
      if (!alreadyRecordedFsrs) {
        const existingCard = this.db.getCardMemory(word.wordId, input.track);
        const { updated, scheduledDays } = scheduleCardReview(
          existingCard,
          word.wordId,
          input.track,
          'Again',
          input.responseMs
        );
        this.db.upsertCardMemory(updated);
        fsrsRatingRecorded = 'Again';
        nextDueIntervalDays = scheduledDays;

        this.db.insertReviewLog({
          sessionId: input.sessionId,
          wordId: word.wordId,
          track: input.track,
          rating: 'Again',
          responseMs: input.responseMs,
          firstTryCorrect: false,
          usedHintLevel: input.usedHintLevel,
          outcome: 'wrong_final',
          sourceType: 'session',
        });

        if (runtime) {
          runtime.fsrsRecordedItems.add(input.itemId);
          runtime.firstTryTotalCount += 1;
        }
      }
      outcome = 'wrong_final';
      revealAnswer = true;
      allowRetry = false;
    } else {
      // Wrong answer!
      if (isFirstAttempt && !alreadyRecordedFsrs) {
        // PRD 4.1: First attempt wrong -> FSRS = Again, do NOT reveal answer yet, give clue & 2nd try!
        const existingCard = this.db.getCardMemory(word.wordId, input.track);
        const { updated, scheduledDays } = scheduleCardReview(
          existingCard,
          word.wordId,
          input.track,
          'Again',
          input.responseMs
        );
        this.db.upsertCardMemory(updated);

        fsrsRatingRecorded = 'Again';
        nextDueIntervalDays = scheduledDays;
        allowRetry = true;
        revealAnswer = false;

        if (isSpellingTrack && spellingDiff?.isNearMiss) {
          outcome = 'near_miss_spelling';
          clueText = `${spellingDiff.hintText} 音节提示：${word.syllables.join(' · ')}`;
        } else {
          outcome = 'wrong_first_try';
          if (isSpellingTrack) {
            clueText = `提示：首字母 "${word.word[0]}"，共 ${word.word.length} 个字母，音节 ${word.syllables.join(' · ')}`;
          } else {
            // Mask out the direct Chinese meaning so the clue guides recall without spoiling the answer
            const rawTip = word.mnemonics[0]?.text ?? '';
            const meaningTokens = word.meaningZh
              .split(/[；;，,、]/)
              .map((s) => s.trim())
              .filter((s) => s.length >= 2);
            let safeTip = rawTip;
            for (const tok of meaningTokens) {
              safeTip = safeTip.replace(new RegExp(escapeRegex(tok), 'g'), '「___」');
            }
            const contextHint = word.examples[0]?.en ? `语境例句：${word.examples[0].en}` : '';
            clueText = safeTip
              ? `${contextHint ? `${contextHint} ｜ ` : ''}记忆线索（${word.mnemonics[0]?.label ?? '提示'}）：${safeTip}`
              : contextHint || `首字母 "${word.word[0]}"，词性 ${word.pos}`;
          }
        }

        this.db.insertReviewLog({
          sessionId: input.sessionId,
          wordId: word.wordId,
          track: input.track,
          rating: 'Again',
          responseMs: input.responseMs,
          firstTryCorrect: false,
          usedHintLevel: input.usedHintLevel,
          outcome,
          sourceType: 'session',
        });

        if (runtime) {
          runtime.fsrsRecordedItems.add(input.itemId);
          runtime.firstTryTotalCount += 1;
        }
      } else {
        // Second attempt also wrong -> now reveal answer calmly
        outcome = 'wrong_final';
        revealAnswer = true;
        allowRetry = false;
      }
    }

    const feedback = input.markUnknown
      ? {
          text: `没关系，已经把 "${word.word}"（${word.meaningShort}）更新进优先复习记忆库啦，先熟悉一下读音和词形。`,
          tone: 'calm' as const,
        }
      : buildInstantFeedback({
          coachName: settings.coachName,
          coachIntensity: settings.coachIntensity,
          outcome,
          word,
          track: input.track,
          scheduledDays: nextDueIntervalDays,
          pastStruggleCount,
          spellingDiff,
          usedHintLevel: input.usedHintLevel,
        });

    return {
      correct: isCorrect,
      revealAnswer,
      allowRetry,
      outcome,
      fsrsRatingRecorded,
      nextDueIntervalDays,
      clueText,
      spellingDiff,
      coachFeedback: feedback.text,
      coachTone: feedback.tone,
    };
  }

  async finishSession(
    sessionId: string,
    apiKey: string | null
  ): Promise<SessionSummary> {
    const runtime = this.activeSessions.get(sessionId);
    const settings = this.db.getSettings();
    const now = new Date();

    const scenarioId = runtime?.state.scenarioId ?? settings.activeScenarioId;
    const track = runtime?.state.track ?? settings.activeTrack;
    const stageIndex = runtime?.state.stageIndex ?? 1;
    const startedMs = runtime ? new Date(runtime.state.startedAt).getTime() : now.getTime();
    const durationSec = Math.max(1, Math.round((now.getTime() - startedMs) / 1000));

    const totalReviewed = runtime?.firstTryTotalCount ?? 0;
    const firstTryAccuracy =
      totalReviewed > 0 ? (runtime?.firstTryCorrectCount ?? 0) / totalReviewed : 1;
    const newWordsLearned = runtime?.newWordsIntroducedIds.size ?? 0;

    // Check if current stage now has all 30 words introduced -> stage test ready!
    const stageWords = this.db.getStageWords(scenarioId, stageIndex);
    const memories = this.db.getCardMemoriesForScenario(scenarioId, track);
    const introducedCount = stageWords.filter((w) => memories.has(w.wordId)).length;
    const stageTestReady = stageWords.length > 0 && introducedCount >= stageWords.length;

    const snapshot = this.buildCoachSnapshot(scenarioId, track);
    const story = await generateSessionStorySummary({
      moments: runtime?.moments ?? [],
      reviewedCount: totalReviewed,
      newWordsLearned,
      firstTryAccuracy,
      stageTestReady,
      snapshot,
      settings,
      apiKey,
    });

    this.db.saveSessionRecord({
      sessionId,
      scenarioId,
      track,
      stageIndex,
      startedAt: runtime?.state.startedAt ?? now.toISOString(),
      endedAt: now.toISOString(),
      reviewedCount: totalReviewed,
      newCount: newWordsLearned,
      accuracy: firstTryAccuracy,
      highlightWord: story.highlightWord,
      summaryText: story.storyText,
    });

    // Store daily one-line memory for cross-day coach callbacks
    const dayKey = now.toISOString().slice(0, 10);
    this.db.addCoachMemory(
      'daily',
      dayKey,
      story.highlightWord
        ? `${dayKey} 在${track === 'spelling' ? '拼写' : '认义'}轨道突破了 "${story.highlightWord}"，完成 ${totalReviewed} 次检验。`
        : `${dayKey} 完成了 ${totalReviewed} 次记忆检验，新学 ${newWordsLearned} 词。`,
      { highlightWord: story.highlightWord, track, scenarioId }
    );

    const momentsSnapshot = runtime ? [...runtime.moments] : [];
    this.activeSessions.delete(sessionId);

    // Fire-and-forget async memory consolidation + next-session personalized deep-dive prep
    // (never blocks session summary screen or card transitions!)
    void this.runPostSessionReflectionAndPrep({
      scenarioId,
      scenarioName: snapshot.scenarioName,
      track,
      moments: momentsSnapshot,
      existingTraits: snapshot.profileTraits,
      settings,
      apiKey,
    });

    return {
      sessionId,
      scenarioId,
      track,
      durationSec,
      totalReviewed,
      newWordsLearned,
      firstTryAccuracy,
      highlightWord: story.highlightWord,
      storyText: story.storyText,
      nextReviewHint: stageTestReady
        ? `第 ${stageIndex} 阶段全部 30 词已学完，现在就可以参加阶段验收测试，解锁下一阶段。`
        : '明天的到期复习已经按 FSRS 记忆曲线排好，明天见。',
      stageTestReady,
      generatedBy: story.generatedBy,
    };
  }

  async runPostSessionReflectionAndPrep(params: {
    scenarioId: string;
    scenarioName: string;
    track: Track;
    moments: SessionMomentEvent[];
    existingTraits: string[];
    settings: UserSettings;
    apiKey: string | null;
  }): Promise<void> {
    try {
      const newTraits = await consolidateProfileMemory({
        moments: params.moments,
        track: params.track,
        scenarioName: params.scenarioName,
        existingTraits: params.existingTraits,
        settings: params.settings,
        apiKey: params.apiKey,
      });
      for (const trait of newTraits) {
        this.db.upsertProfileTrait(trait.key, trait.content, 'auto_reflection');
      }

      const weakWords = this.db.getRecentWeakWordEntries(params.scenarioId, params.track, 4);
      if (weakWords.length >= 2) {
        const updatedTraits = this.db.listProfileTraits(8).map((t) => t.content);
        const prepared = await pregeneratePersonalizedDeepDive({
          weakWords,
          profileTraits: updatedTraits,
          scenarioName: params.scenarioName,
          track: params.track,
          settings: params.settings,
          apiKey: params.apiKey,
        });
        if (prepared) {
          this.db.savePreparedDeepDive(
            params.scenarioId,
            params.track,
            prepared.content,
            prepared.generatedBy
          );
        }
      }
    } catch {
      // Background reflection failures must never impact core study flow
    }
  }
}
