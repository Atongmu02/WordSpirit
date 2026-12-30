import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  ContentPackManifest,
  DashboardData,
  DeepDiveContent,
  SessionState,
  SessionSummary,
  SpiritChatMessage,
  SpiritChatRequest,
  SpiritChatResponse,
  SpiritProfileTrait,
  StageDefinition,
  StageTestAnswerRecord,
  StageTestResult,
  StageTestSession,
  SubmitAnswerInput,
  SubmitAnswerResult,
  Track,
  TrackDashboardStats,
  UserSettings,
  WordEntry,
} from './types';
import { WordSpiritDB } from './db';
import {
  clearPackAudioCache,
  importPackFromFile,
  importPackObject,
  loadBundledPacks,
} from './contentPack';
import { SessionEngine } from './sessionEngine';
import { StageTestEngine } from './stageTestEngine';
import {
  buildLocalOpeningGreeting,
  chatWithSpirit,
  pregeneratePersonalizedDeepDive,
  synthesizeCoachOnlineTts,
  testLlmConnection,
} from './coachAgent';

export interface CredentialStore {
  getApiKey(): string | null;
  setApiKey(apiKey: string): void;
  clearApiKey(): void;
}

export class WordSpiritService {
  readonly db: WordSpiritDB;
  readonly sessionEngine: SessionEngine;
  readonly stageTestEngine: StageTestEngine;

  constructor(
    db: WordSpiritDB,
    private credentials: CredentialStore,
    private packsRootDir: string
  ) {
    this.db = db;
    this.sessionEngine = new SessionEngine(db);
    this.stageTestEngine = new StageTestEngine(db);
  }

  static async create(options: {
    dbFilePath: string | null;
    packsRootDir: string;
    credentials: CredentialStore;
  }): Promise<WordSpiritService> {
    const db = await WordSpiritDB.open(options.dbFilePath);
    const service = new WordSpiritService(db, options.credentials, options.packsRootDir);
    loadBundledPacks(db, options.packsRootDir);
    return service;
  }

  getSettings(): UserSettings {
    const s = this.db.getSettings();
    return {
      ...s,
      hasApiKey: Boolean(this.credentials.getApiKey()),
    };
  }

  saveSettings(patch: Partial<UserSettings> & { apiKey?: string | null }): UserSettings {
    const { apiKey, hasApiKey: _ignored, ...rest } = patch;
    if (typeof apiKey === 'string') {
      if (apiKey.trim()) {
        this.credentials.setApiKey(apiKey.trim());
      } else {
        this.credentials.clearApiKey();
      }
    } else if (apiKey === null) {
      this.credentials.clearApiKey();
    }
    const updated = this.db.saveSettings(rest);
    return {
      ...updated,
      hasApiKey: Boolean(this.credentials.getApiKey()),
    };
  }

  private buildTrackStats(scenarioId: string, track: Track): TrackDashboardStats {
    const stages = this.db.getStages(scenarioId);
    const progress = this.db.getStageProgress(scenarioId, track);
    const currentStage =
      stages.find((s) => s.stageIndex === progress.unlockedStage) ?? stages[0];
    const currentStageIndex = currentStage?.stageIndex ?? 1;
    const currentStageWords = this.db.getStageWords(scenarioId, currentStageIndex);
    const memories = this.db.getCardMemoriesForScenario(scenarioId, track);
    const nowIso = new Date().toISOString();

    const currentStageIntroduced = currentStageWords.filter((w) =>
      memories.has(w.wordId)
    ).length;
    const currentStageMastered = currentStageWords.filter(
      (w) => memories.get(w.wordId)?.mastered
    ).length;
    const dueReviewCount = this.db
      .getDueCards(scenarioId, track, nowIso)
      .filter((c) => c.stageIndex <= currentStageIndex).length;

    const stageTestUnlocked =
      currentStageWords.length > 0 && currentStageIntroduced >= currentStageWords.length;
    const stageTestPassed = this.db.hasPassedStageTest(
      scenarioId,
      track,
      currentStageIndex
    );

    let totalIntroducedAllStages = 0;
    let totalMasteredAllStages = 0;
    for (const mem of memories.values()) {
      totalIntroducedAllStages += 1;
      if (mem.mastered) totalMasteredAllStages += 1;
    }

    return {
      track,
      unlockedStage: currentStageIndex,
      totalStages: stages.length,
      currentStageTitle: currentStage?.title ?? `第 ${currentStageIndex} 阶段`,
      currentStageBand: currentStage?.difficultyBand ?? '',
      currentStageIntroduced,
      currentStageTotal: currentStageWords.length,
      currentStageMastered,
      dueReviewCount,
      stageTestUnlocked,
      stageTestPassed,
      totalIntroducedAllStages,
      totalMasteredAllStages,
    };
  }

  getDashboard(): DashboardData {
    const settings = this.getSettings();
    const packs = this.db.listContentPacks();
    if (packs.length === 0) {
      throw new Error('未找到任何内容包，请先构建或导入内容包。');
    }

    let activeRecord = packs.find((p) => p.manifest.scenarioId === settings.activeScenarioId);
    if (!activeRecord) {
      activeRecord = packs[0];
      this.db.saveSettings({ activeScenarioId: activeRecord.manifest.scenarioId });
    }

    const scenarioId = activeRecord.manifest.scenarioId;
    const recognition = this.buildTrackStats(scenarioId, 'recognition');
    const spelling = this.buildTrackStats(scenarioId, 'spelling');
    const snapshot = this.sessionEngine.buildCoachSnapshot(scenarioId, settings.activeTrack);
    const coachGreeting = buildLocalOpeningGreeting(snapshot);
    const recentDaily = this.db.getCoachMemories('daily', 1)[0]?.content ?? null;
    const todayPrefix = new Date().toISOString().slice(0, 10);

    return {
      activeScenario: activeRecord.manifest,
      scenarios: packs.map((p) => p.manifest),
      settings,
      recognition,
      spelling,
      coachGreeting,
      recentDailyNote: recentDaily,
      todayCompletedCount: this.db.getTodayCompletedCount(todayPrefix),
    };
  }

  getScenarioStagesWithStatus(scenarioId: string): {
    manifest: ContentPackManifest;
    stages: Array<
      Omit<StageDefinition, 'words'> & {
        words: Array<{
          wordId: string;
          word: string;
          pos: string;
          meaningShort: string;
          phoneticUs: string;
          recognitionState: 'new' | 'learning' | 'mastered';
          spellingState: 'new' | 'learning' | 'mastered';
        }>;
      }
    >;
    recognitionUnlockedStage: number;
    spellingUnlockedStage: number;
  } {
    const rec = this.db.getContentPackRecord(scenarioId);
    if (!rec) throw new Error(`Scenario not found: ${scenarioId}`);

    const stages = this.db.getStages(scenarioId);
    const allWords = this.db.getAllScenarioWords(scenarioId);
    const wordsByStage = new Map<number, typeof allWords>();
    for (const w of allWords) {
      const bucket = wordsByStage.get(w.stageIndex);
      if (bucket) bucket.push(w);
      else wordsByStage.set(w.stageIndex, [w]);
    }
    const recMems = this.db.getCardMemoriesForScenario(scenarioId, 'recognition');
    const spellMems = this.db.getCardMemoriesForScenario(scenarioId, 'spelling');

    const mapState = (
      memMap: Map<string, { mastered: boolean }>,
      wordId: string
    ): 'new' | 'learning' | 'mastered' => {
      const m = memMap.get(wordId);
      if (!m) return 'new';
      return m.mastered ? 'mastered' : 'learning';
    };

    return {
      manifest: rec.manifest,
      recognitionUnlockedStage: this.db.getStageProgress(scenarioId, 'recognition').unlockedStage,
      spellingUnlockedStage: this.db.getStageProgress(scenarioId, 'spelling').unlockedStage,
      stages: stages.map((st) => ({
        ...st,
        words: (wordsByStage.get(st.stageIndex) ?? []).map((w) => ({
          wordId: w.wordId,
          word: w.word,
          pos: w.pos,
          meaningShort: w.meaningShort,
          phoneticUs: w.phoneticUs,
          recognitionState: mapState(recMems, w.wordId),
          spellingState: mapState(spellMems, w.wordId),
        })),
      })),
    };
  }

  getWord(wordId: string): WordEntry | null {
    return this.db.getWordById(wordId);
  }

  getWordsByIds(wordIds: string[]): Record<string, WordEntry> {
    const map: Record<string, WordEntry> = {};
    for (const id of wordIds) {
      const w = this.db.getWordById(id);
      if (w) map[id] = w;
    }
    return map;
  }

  /**
   * Resolves a pre-generated offline WAV/MP3 audio file to a base64 data URI
   * so the renderer plays it cleanly without exposing local filesystem paths.
   */
  getWordAudioDataUrl(
    scenarioId: string,
    relativeAudioPath: string | undefined
  ): string | null {
    if (!relativeAudioPath) return null;
    const rec = this.db.getContentPackRecord(scenarioId);
    if (!rec) return null;
    const fullPath = path.resolve(rec.packDir, relativeAudioPath);
    // Prevent path traversal outside pack directory
    if (!fullPath.startsWith(path.resolve(rec.packDir))) {
      return null;
    }
    if (!fs.existsSync(fullPath)) return null;
    const ext = path.extname(fullPath).toLowerCase();
    const mime = ext === '.mp3' ? 'audio/mpeg' : ext === '.ogg' ? 'audio/ogg' : 'audio/wav';
    const data = fs.readFileSync(fullPath);
    return `data:${mime};base64,${data.toString('base64')}`;
  }

  // ---- Sessions ----
  startSession(
    scenarioId: string,
    track: Track,
    options?: { focusWordIds?: string[]; maxNewWords?: number }
  ): SessionState {
    return this.sessionEngine.startSession(scenarioId, track, options);
  }

  markWordIntroduced(sessionId: string, wordId: string, track: Track): void {
    this.sessionEngine.markWordIntroduced(sessionId, wordId, track);
  }

  submitAnswer(input: SubmitAnswerInput): SubmitAnswerResult {
    return this.sessionEngine.submitAnswer(input);
  }

  async finishSession(sessionId: string): Promise<SessionSummary> {
    return this.sessionEngine.finishSession(sessionId, this.credentials.getApiKey());
  }

  // ---- Stage Tests ----
  startStageTest(scenarioId: string, track: Track, stageIndex: number): StageTestSession {
    return this.stageTestEngine.startStageTest(scenarioId, track, stageIndex);
  }

  evaluateStageTestAnswer(
    testId: string,
    questionIndex: number,
    userAnswer: string,
    responseMs: number
  ): StageTestAnswerRecord {
    return this.stageTestEngine.evaluateSingleTestAnswer(
      testId,
      questionIndex,
      userAnswer,
      responseMs
    );
  }

  completeStageTest(testId: string, records: StageTestAnswerRecord[]): StageTestResult {
    return this.stageTestEngine.completeStageTest(testId, records);
  }

  // ---- Coach & Packs ----
  flagExample(wordId: string, exampleId: string, reason: string): { ok: true } {
    this.db.flagExample(wordId, exampleId, reason);
    return { ok: true };
  }

  async testModelConnection(override?: {
    llmBaseUrl?: string;
    llmModel?: string;
    apiKey?: string;
  }): Promise<{ ok: boolean; message: string }> {
    const settings = this.getSettings();
    const effectiveSettings: UserSettings = {
      ...settings,
      llmBaseUrl: override?.llmBaseUrl ?? settings.llmBaseUrl,
      llmModel: override?.llmModel ?? settings.llmModel,
    };
    const key = override?.apiKey?.trim() || this.credentials.getApiKey() || '';
    return testLlmConnection(effectiveSettings, key);
  }

  async getCoachSpeechAudio(text: string): Promise<string | null> {
    const settings = this.getSettings();
    return synthesizeCoachOnlineTts(text, settings, this.credentials.getApiKey());
  }

  importContentPack(packJsonPath: string): ContentPackManifest {
    return importPackFromFile(this.db, packJsonPath);
  }

  importContentPackJson(
    rawJson: string,
    importedPacksRoot: string
  ): ContentPackManifest {
    const pack = JSON.parse(rawJson);
    const scenarioId = String(pack?.manifest?.scenarioId ?? 'custom-pack').replace(
      /[^a-zA-Z0-9_-]/g,
      '_'
    );
    const targetDir = path.join(importedPacksRoot, scenarioId);
    fs.mkdirSync(targetDir, { recursive: true });
    const manifest = importPackObject(this.db, pack, targetDir);
    fs.writeFileSync(
      path.join(targetDir, 'pack.json'),
      JSON.stringify(pack, null, 2),
      'utf-8'
    );
    return manifest;
  }

  clearAudioCache(scenarioId: string): { freedBytes: number } {
    return clearPackAudioCache(this.db, scenarioId);
  }

  resetProgress(scenarioId: string, track?: Track): { ok: true } {
    this.db.resetLearningProgress(scenarioId, track);
    return { ok: true };
  }

  // ---- Multi-Turn Spirit Chat & Long-Term Profile Memory ----
  getSpiritChatHistory(): SpiritChatMessage[] {
    return this.db.getRecentChatMessages(24);
  }

  clearSpiritChat(): { ok: true } {
    this.db.clearChatMessages();
    return { ok: true };
  }

  async sendSpiritChat(req: SpiritChatRequest): Promise<SpiritChatResponse> {
    const cleanText = req.message.trim();
    if (!cleanText) {
      throw new Error('消息不能为空');
    }

    const settings = this.getSettings();
    const historyBefore = this.db.getRecentChatMessages(16);
    const snapshot = this.sessionEngine.buildCoachSnapshot(req.scenarioId, req.track);
    const currentWord = req.currentWordId ? this.db.getWordById(req.currentWordId) : null;
    const weakWords = this.db.getRecentWeakWordEntries(req.scenarioId, req.track, 5);

    const userMsg: SpiritChatMessage = {
      id: `chat_u_${crypto.randomUUID().slice(0, 8)}`,
      role: 'user',
      content: cleanText,
      wordContext: currentWord?.word ?? null,
      createdAt: new Date().toISOString(),
    };
    this.db.appendChatMessage(userMsg);

    const result = await chatWithSpirit({
      userMessage: cleanText,
      history: historyBefore,
      snapshot,
      currentWord,
      weakWords,
      settings,
      apiKey: this.credentials.getApiKey(),
    });

    let newTraitSaved: string | null = null;
    if (result.extractedTrait) {
      this.db.upsertProfileTrait(
        result.extractedTrait.key,
        result.extractedTrait.content,
        'chat'
      );
      newTraitSaved = result.extractedTrait.content;
    }

    const assistantMsg: SpiritChatMessage = {
      id: `chat_a_${crypto.randomUUID().slice(0, 8)}`,
      role: 'assistant',
      content: result.reply,
      wordContext: currentWord?.word ?? null,
      createdAt: new Date().toISOString(),
    };
    this.db.appendChatMessage(assistantMsg);

    return {
      reply: result.reply,
      mood: result.mood,
      generatedBy: result.generatedBy,
      newTraitSaved,
      history: this.db.getRecentChatMessages(24),
    };
  }

  getProfileTraits(): SpiritProfileTrait[] {
    return this.db.listProfileTraits(16);
  }

  addProfileTrait(content: string): SpiritProfileTrait {
    const clean = content.trim();
    if (!clean) throw new Error('记忆内容不能为空');
    const key = `manual_${crypto.randomUUID().slice(0, 6)}`;
    return this.db.upsertProfileTrait(key, clean.slice(0, 80), 'manual');
  }

  deleteProfileTrait(id: number): { ok: true } {
    this.db.deleteProfileTrait(id);
    return { ok: true };
  }

  getPreparedDeepDiveStatus(
    scenarioId: string,
    track: Track
  ): { ready: boolean; title?: string; generatedBy?: 'llm' | 'local' } {
    const peek = this.db.peekPreparedDeepDive(scenarioId, track);
    if (!peek) return { ready: false };
    return { ready: true, title: peek.content.title, generatedBy: peek.generatedBy };
  }

  async prepareDeepDiveNow(
    scenarioId: string,
    track: Track
  ): Promise<{ prepared: boolean; content?: DeepDiveContent; message: string }> {
    const settings = this.getSettings();
    const pack = this.db.getContentPackRecord(scenarioId);
    const weakWords = this.db.getRecentWeakWordEntries(scenarioId, track, 4);
    if (weakWords.length < 2) {
      return {
        prepared: false,
        message: '当前薄弱词还不足 2 个，多刷几张词卡后词灵就会为你自动备好专属错词深潜卡！',
      };
    }
    const traits = this.db.listProfileTraits(8).map((t) => t.content);
    const res = await pregeneratePersonalizedDeepDive({
      weakWords,
      profileTraits: traits,
      scenarioName: pack?.manifest.scenarioName ?? scenarioId,
      track,
      settings,
      apiKey: this.credentials.getApiKey(),
    });
    if (!res) {
      return { prepared: false, message: '暂未生成专属深潜卡。' };
    }
    this.db.savePreparedDeepDive(scenarioId, track, res.content, res.generatedBy);
    return {
      prepared: true,
      content: res.content,
      message: `已提前备好「${res.content.title}」，下次学习会话中段会自动为你呈现！`,
    };
  }

  close(): void {
    this.db.close();
  }
}
