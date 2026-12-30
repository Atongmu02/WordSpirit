import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { WordSpiritService } from '../src/core/appService';
import { analyzeSpellingDiff } from '../src/core/spellingDiff';
import { computeStagesChecksum } from '../src/core/contentPack';
import type { ContentPack } from '../src/core/types';

function createTempService() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wordspirit-test-'));
  const dbPath = path.join(tmpDir, 'test.sqlite');
  let apiKey: string | null = null;
  return {
    tmpDir,
    async open() {
      return WordSpiritService.create({
        dbFilePath: dbPath,
        packsRootDir: path.resolve(process.cwd(), 'packs'),
        credentials: {
          getApiKey: () => apiKey,
          setApiKey: (k) => {
            apiKey = k;
          },
          clearApiKey: () => {
            apiKey = null;
          },
        },
      });
    },
  };
}

describe('WordSpirit Core Acceptance Suite', () => {
  it('loads both bundled content packs with 2 stages x 30 words each and verified checksums', async () => {
    const env = createTempService();
    const svc = await env.open();
    try {
      const dash = svc.getDashboard();
      expect(dash.scenarios.length).toBeGreaterThanOrEqual(3);
      const reading = dash.scenarios.find((s) => s.scenarioId === 'original-reading');
      const exam = dash.scenarios.find((s) => s.scenarioId === 'exam-core');
      const cet4 = dash.scenarios.find((s) => s.scenarioId === 'cet4-core');
      expect(reading?.wordCount).toBe(60);
      expect(reading?.stageCount).toBe(2);
      expect(exam?.wordCount).toBe(60);
      expect(exam?.stageCount).toBe(2);
      expect(cet4?.wordCount).toBeGreaterThan(4000);
      expect(cet4?.stageCount).toBeGreaterThan(100);

      // Verify offline audio file resolves cleanly to a data URL
      const stage1Words = svc.db.getStageWords('original-reading', 1);
      expect(stage1Words).toHaveLength(30);
      const audioUrl = svc.getWordAudioDataUrl('original-reading', stage1Words[0].audioUs);
      expect(audioUrl).toMatch(/^data:audio\/wav;base64,/);
    } finally {
      svc.close();
      fs.rmSync(env.tmpDir, { recursive: true, force: true });
    }
  });

  it('keeps recognition and spelling tracks completely independent in FSRS and stage unlocks', async () => {
    const env = createTempService();
    const svc = await env.open();
    try {
      const stage1Words = svc.db.getStageWords('original-reading', 1);
      const target = stage1Words[0];

      const recSession = svc.startSession('original-reading', 'recognition', { maxNewWords: 3 });
      svc.markWordIntroduced(recSession.sessionId, target.wordId, 'recognition');
      const recallItem = recSession.items.find(
        (it) => it.kind === 'new_recall' && it.wordId === target.wordId
      );
      expect(recallItem).toBeDefined();

      const res = svc.submitAnswer({
        sessionId: recSession.sessionId,
        itemId: recallItem!.itemId,
        wordId: target.wordId,
        track: 'recognition',
        userAnswer: target.wordId,
        attemptNumber: 1,
        usedHintLevel: 0,
        responseMs: 1400,
      });
      expect(res.correct).toBe(true);
      expect(res.fsrsRatingRecorded).toBe('Easy');

      // Recognition card has FSRS history; Spelling card for the EXACT SAME WORD must still be null!
      const recMem = svc.db.getCardMemory(target.wordId, 'recognition');
      const spellMem = svc.db.getCardMemory(target.wordId, 'spelling');
      expect(recMem).not.toBeNull();
      expect(recMem!.reps).toBe(1);
      expect(spellMem).toBeNull();
    } finally {
      svc.close();
      fs.rmSync(env.tmpDir, { recursive: true, force: true });
    }
  });

  it('enforces wrong-first-clue-then-retry rule without double-recording FSRS success', async () => {
    const env = createTempService();
    const svc = await env.open();
    try {
      const stage1Words = svc.db.getStageWords('original-reading', 1);
      const target = stage1Words[0]; // reluctant

      const spellSession = svc.startSession('original-reading', 'spelling', { maxNewWords: 3 });
      const recallItem = spellSession.items.find(
        (it) => it.kind === 'new_recall' && it.wordId === target.wordId
      )!;

      // Attempt 1: Near-miss spelling (1 letter off)
      const attempt1 = svc.submitAnswer({
        sessionId: spellSession.sessionId,
        itemId: recallItem.itemId,
        wordId: target.wordId,
        track: 'spelling',
        userAnswer: 'reluctent',
        attemptNumber: 1,
        usedHintLevel: 0,
        responseMs: 4200,
      });
      expect(attempt1.correct).toBe(false);
      expect(attempt1.allowRetry).toBe(true);
      expect(attempt1.revealAnswer).toBe(false);
      expect(attempt1.outcome).toBe('near_miss_spelling');
      expect(attempt1.fsrsRatingRecorded).toBe('Again');
      expect(attempt1.spellingDiff?.isNearMiss).toBe(true);

      const memAfterFirst = svc.db.getCardMemory(target.wordId, 'spelling')!;
      const repsAfterFirst = memAfterFirst.reps;

      // Attempt 2: User self-corrects using the clue!
      const attempt2 = svc.submitAnswer({
        sessionId: spellSession.sessionId,
        itemId: recallItem.itemId,
        wordId: target.wordId,
        track: 'spelling',
        userAnswer: 'reluctant',
        attemptNumber: 2,
        usedHintLevel: 0,
        responseMs: 2500,
      });
      expect(attempt2.correct).toBe(true);
      expect(attempt2.revealAnswer).toBe(true);
      expect(attempt2.outcome).toBe('self_corrected');
      expect(attempt2.fsrsRatingRecorded).toBeNull(); // Must NOT double-record FSRS success!

      const memAfterSecond = svc.db.getCardMemory(target.wordId, 'spelling')!;
      expect(memAfterSecond.reps).toBe(repsAfterFirst);

      // Finish offline session -> story summary highlights self-corrected word
      const summary = await svc.finishSession(spellSession.sessionId);
      expect(summary.generatedBy).toBe('local');
      expect(summary.highlightWord).toBe('reluctant');
      expect(summary.storyText).toContain('reluctant');
    } finally {
      svc.close();
      fs.rmSync(env.tmpDir, { recursive: true, force: true });
    }
  });

  it('detects all 4 types of near-miss spelling errors (substitution, deletion, insertion, transposition)', () => {
    expect(analyzeSpellingDiff('reluctant', 'reluctent').kind).toBe('substitution');
    expect(analyzeSpellingDiff('reluctant', 'reluctnt').kind).toBe('deletion');
    expect(analyzeSpellingDiff('reluctant', 'reluctannt').kind).toBe('insertion');
    expect(analyzeSpellingDiff('reluctant', 'reluctnat').kind).toBe('transposition');
    expect(analyzeSpellingDiff('reluctant', 'completelywrong').isNearMiss).toBe(false);
  });

  it('enforces 70/30 stage test sampling, pass/fail rules, independent track unlocking, and FSRS writeback', async () => {
    const env = createTempService();
    const svc = await env.open();
    try {
      const s1Words = svc.db.getStageWords('original-reading', 1);
      const s2Words = svc.db.getStageWords('original-reading', 2);

      // Stage 1 test must be locked before all 30 words are introduced
      expect(() => svc.startStageTest('original-reading', 'recognition', 1)).toThrow();

      // Introduce all 30 Stage 1 words on recognition track ONLY
      const s1Session = svc.startSession('original-reading', 'recognition', { maxNewWords: 30 });
      for (const w of s1Words) {
        svc.markWordIntroduced(s1Session.sessionId, w.wordId, 'recognition');
      }

      // Spelling track must still be locked!
      expect(() => svc.startStageTest('original-reading', 'spelling', 1)).toThrow();

      // Start Stage 1 test on recognition track -> fail it intentionally (10/14 current -> <12)
      const failTest = svc.startStageTest('original-reading', 'recognition', 1);
      expect(failTest.questions).toHaveLength(20);
      expect(failTest.currentStageTotal).toBe(14);
      expect(failTest.priorStageTotal).toBe(6);

      let currentAnsweredCorrect = 0;
      const failRecords = failTest.questions.map((q) => {
        const answerCorrect = q.isCurrentStage ? currentAnsweredCorrect++ < 10 : true;
        return svc.evaluateStageTestAnswer(
          failTest.testId,
          q.questionIndex,
          answerCorrect ? q.wordId : 'wrong_id',
          1500
        );
      });
      const failRes = svc.completeStageTest(failTest.testId, failRecords);
      expect(failRes.passed).toBe(false);
      expect(failRes.unlockedNextStage).toBeNull();
      expect(failRes.missedCurrentWords).toHaveLength(4);
      expect(svc.db.getStageProgress('original-reading', 'recognition').unlockedStage).toBe(1);

      // Retake Stage 1 test -> pass it (13/14 current, 5/6 review) -> unlocks Stage 2 on recognition ONLY!
      const passTest = svc.startStageTest('original-reading', 'recognition', 1);
      let cPass = 0;
      let pPass = 0;
      const passRecords = passTest.questions.map((q) => {
        const answerCorrect = q.isCurrentStage ? cPass++ < 13 : pPass++ < 5;
        return svc.evaluateStageTestAnswer(
          passTest.testId,
          q.questionIndex,
          answerCorrect ? q.wordId : 'wrong_id',
          1500
        );
      });
      const passRes = svc.completeStageTest(passTest.testId, passRecords);
      expect(passRes.passed).toBe(true);
      expect(passRes.unlockedNextStage).toBe(2);
      expect(svc.db.getStageProgress('original-reading', 'recognition').unlockedStage).toBe(2);
      expect(svc.db.getStageProgress('original-reading', 'spelling').unlockedStage).toBe(1);

      // Now introduce all 30 Stage 2 words and verify Stage 2 test draws 14 Stage-2 + 6 Stage-1 words!
      const s2Session = svc.startSession('original-reading', 'recognition', { maxNewWords: 30 });
      for (const w of s2Words) {
        svc.markWordIntroduced(s2Session.sessionId, w.wordId, 'recognition');
      }
      const s2Test = svc.startStageTest('original-reading', 'recognition', 2);
      expect(s2Test.questions).toHaveLength(20);
      expect(s2Test.questions.filter((q) => q.stageIndex === 2 && q.isCurrentStage)).toHaveLength(14);
      expect(s2Test.questions.filter((q) => q.stageIndex === 1 && !q.isCurrentStage)).toHaveLength(6);

      // Answer 12/14 current correctly and 4/6 prior correctly -> must pass AND return 2 missed prior words
      let c2 = 0;
      let p2 = 0;
      const s2Records = s2Test.questions.map((q) => {
        const ok = q.isCurrentStage ? c2++ < 12 : p2++ < 4;
        return svc.evaluateStageTestAnswer(
          s2Test.testId,
          q.questionIndex,
          ok ? q.wordId : 'wrong_id',
          1400
        );
      });
      const s2Res = svc.completeStageTest(s2Test.testId, s2Records);
      expect(s2Res.passed).toBe(true);
      expect(s2Res.missedPriorWords).toHaveLength(2);
      expect(s2Res.missedPriorWords.every((w) => w.returnedToQueue)).toBe(true);
    } finally {
      svc.close();
      fs.rmSync(env.tmpDir, { recursive: true, force: true });
    }
  });

  it('preserves all learning progress when upgrading a content pack version', async () => {
    const env = createTempService();
    const svc = await env.open();
    try {
      const targetWord = svc.db.getStageWords('original-reading', 1)[0];
      const sess = svc.startSession('original-reading', 'recognition', { maxNewWords: 3 });
      const recall = sess.items.find((i) => i.kind === 'new_recall' && i.wordId === targetWord.wordId)!;
      svc.submitAnswer({
        sessionId: sess.sessionId,
        itemId: recall.itemId,
        wordId: targetWord.wordId,
        track: 'recognition',
        userAnswer: targetWord.wordId,
        attemptNumber: 1,
        usedHintLevel: 0,
        responseMs: 1200,
      });

      const memBefore = svc.db.getCardMemory(targetWord.wordId, 'recognition')!;
      expect(memBefore.reps).toBe(1);

      // Build an upgraded v1.1.0 pack with an edited example sentence
      const origPackPath = path.resolve(process.cwd(), 'packs', 'original-reading', 'pack.json');
      const upgraded = JSON.parse(fs.readFileSync(origPackPath, 'utf-8')) as ContentPack;
      upgraded.manifest.version = '1.1.0';
      upgraded.stages[0].words[0].examples[0].zh = '升级后的更自然中文例句翻译。';
      upgraded.manifest.checksum = computeStagesChecksum(upgraded);

      const upgradedPath = path.join(env.tmpDir, 'pack-v1.1.0.json');
      fs.writeFileSync(upgradedPath, JSON.stringify(upgraded), 'utf-8');

      const importedManifest = svc.importContentPack(upgradedPath);
      expect(importedManifest.version).toBe('1.1.0');

      // Upgraded text applied, AND learning progress completely preserved!
      const updatedWord = svc.db.getWordById(targetWord.wordId)!;
      expect(updatedWord.examples[0].zh).toBe('升级后的更自然中文例句翻译。');
      const memAfter = svc.db.getCardMemory(targetWord.wordId, 'recognition')!;
      expect(memAfter.reps).toBe(memBefore.reps);
      expect(memAfter.due).toBe(memBefore.due);
      expect(memAfter.stability).toBe(memBefore.stability);
    } finally {
      svc.close();
      fs.rmSync(env.tmpDir, { recursive: true, force: true });
    }
  });

  it('includes word + meaning on all 4 choices and logs FSRS Again when clicking "不认识" in blind listening', async () => {
    const env = createTempService();
    const svc = await env.open();
    try {
      const sess = svc.startSession('original-reading', 'recognition', { maxNewWords: 6 });
      const recallItems = sess.items.filter((i) => i.kind === 'new_recall');
      expect(recallItems.length).toBeGreaterThanOrEqual(3);

      // Verify all multiple-choice questions populate revealWord and revealMeaning for all 4 choices
      for (const item of recallItems) {
        expect(item.choices).toHaveLength(4);
        for (const ch of item.choices!) {
          expect(ch.revealWord).toBeTruthy();
          expect(ch.revealMeaning).toBeTruthy();
        }
      }

      // Simulate clicking "不认识" on an audio_to_meaning blind listening item
      const audioItem = recallItems.find((i) => i.questionType === 'audio_to_meaning') ?? recallItems[0];
      const res = svc.submitAnswer({
        sessionId: sess.sessionId,
        itemId: audioItem.itemId,
        wordId: audioItem.wordId,
        track: 'recognition',
        userAnswer: '__unknown__',
        attemptNumber: 1,
        usedHintLevel: 0,
        responseMs: 2100,
        markUnknown: true,
      });

      expect(res.correct).toBe(false);
      expect(res.revealAnswer).toBe(true);
      expect(res.allowRetry).toBe(false);
      expect(res.fsrsRatingRecorded).toBe('Again');

      const mem = svc.db.getCardMemory(audioItem.wordId, 'recognition');
      expect(mem).not.toBeNull();
      expect(mem!.reps).toBe(1);
    } finally {
      svc.close();
      fs.rmSync(env.tmpDir, { recursive: true, force: true });
    }
  });

  it('resets learning progress cleanly per-track or for the full scenario', async () => {
    const env = createTempService();
    const svc = await env.open();
    try {
      const target = svc.db.getStageWords('original-reading', 1)[0];
      const recSess = svc.startSession('original-reading', 'recognition', { maxNewWords: 2 });
      svc.markWordIntroduced(recSess.sessionId, target.wordId, 'recognition');
      const spellSess = svc.startSession('original-reading', 'spelling', { maxNewWords: 2 });
      svc.markWordIntroduced(spellSess.sessionId, target.wordId, 'spelling');
      svc.db.setUnlockedStage('original-reading', 'recognition', 2);

      // Reset ONLY recognition track -> spelling track must stay untouched!
      svc.resetProgress('original-reading', 'recognition');
      expect(svc.db.getCardMemory(target.wordId, 'recognition')).toBeNull();
      expect(svc.db.getStageProgress('original-reading', 'recognition').unlockedStage).toBe(1);
      expect(svc.db.getCardMemory(target.wordId, 'spelling')).not.toBeNull();

      // Reset entire scenario -> both tracks cleared!
      svc.resetProgress('original-reading');
      expect(svc.db.getCardMemory(target.wordId, 'spelling')).toBeNull();
    } finally {
      svc.close();
      fs.rmSync(env.tmpDir, { recursive: true, force: true });
    }
  });

  it('supports multi-turn Spirit chat, preference memory consolidation, and async personalized deep-dive prep', async () => {
    const env = createTempService();
    const svc = await env.open();
    try {
      const stage1 = svc.db.getStageWords('original-reading', 1);
      // 1. Multi-turn chat extracting & saving a long-term user preference
      const chatRes = await svc.sendSpiritChat({
        message: '记住：我喜欢词根拆解，不要谐音梗',
        scenarioId: 'original-reading',
        track: 'recognition',
        currentWordId: stage1[0].wordId,
      });
      expect(chatRes.reply.length).toBeGreaterThan(5);
      expect(chatRes.newTraitSaved).toContain('词根拆解');
      expect(chatRes.history).toHaveLength(2);

      const traits = svc.getProfileTraits();
      expect(traits.some((t) => t.content.includes('词根拆解'))).toBe(true);

      // 2. Create 2 weak words -> pre-generate personalized deep-dive -> consumed in next session!
      const s1 = svc.startSession('original-reading', 'recognition', { maxNewWords: 4 });
      const recalls = s1.items.filter((i) => i.kind === 'new_recall').slice(0, 2);
      for (const r of recalls) {
        svc.submitAnswer({
          sessionId: s1.sessionId,
          itemId: r.itemId,
          wordId: r.wordId,
          track: 'recognition',
          userAnswer: '__unknown__',
          attemptNumber: 1,
          usedHintLevel: 0,
          responseMs: 1800,
          markUnknown: true,
        });
      }

      const prep = await svc.prepareDeepDiveNow('original-reading', 'recognition');
      expect(prep.prepared).toBe(true);
      expect(prep.content?.personalized).toBe(true);
      expect(svc.getPreparedDeepDiveStatus('original-reading', 'recognition').ready).toBe(true);

      // Next session consumes that pre-generated personalized deep-dive card with 0ms latency!
      const s2 = svc.startSession('original-reading', 'recognition', { maxNewWords: 4 });
      const dd = s2.items.find((i) => i.kind === 'deep_dive');
      expect(dd?.deepDive?.personalized).toBe(true);
      expect(svc.getPreparedDeepDiveStatus('original-reading', 'recognition').ready).toBe(false);
    } finally {
      svc.close();
      fs.rmSync(env.tmpDir, { recursive: true, force: true });
    }
  });
});
