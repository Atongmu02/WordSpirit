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
  UserSettings,
  WordEntry,
} from '../core/types';

export interface ScenarioStagesOverview {
  manifest: ContentPackManifest;
  recognitionUnlockedStage: number;
  spellingUnlockedStage: number;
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
}

export interface WordSpiritAPI {
  getDashboard(): Promise<DashboardData>;
  getSettings(): Promise<UserSettings>;
  saveSettings(patch: Partial<UserSettings> & { apiKey?: string | null }): Promise<UserSettings>;
  getScenarioStages(scenarioId: string): Promise<ScenarioStagesOverview>;
  getWordsByIds(wordIds: string[]): Promise<Record<string, WordEntry>>;
  getAudioDataUrl(scenarioId: string, relativePath?: string): Promise<string | null>;
  startSession(
    scenarioId: string,
    track: Track,
    options?: { focusWordIds?: string[]; maxNewWords?: number }
  ): Promise<SessionState>;
  markWordIntroduced(sessionId: string, wordId: string, track: Track): Promise<void>;
  submitAnswer(input: SubmitAnswerInput): Promise<SubmitAnswerResult>;
  finishSession(sessionId: string): Promise<SessionSummary>;
  startStageTest(scenarioId: string, track: Track, stageIndex: number): Promise<StageTestSession>;
  evaluateStageTestAnswer(
    testId: string,
    questionIndex: number,
    userAnswer: string,
    responseMs: number
  ): Promise<StageTestAnswerRecord>;
  completeStageTest(testId: string, records: StageTestAnswerRecord[]): Promise<StageTestResult>;
  flagExample(wordId: string, exampleId: string, reason: string): Promise<{ ok: true }>;
  testModelConnection(override?: {
    llmBaseUrl?: string;
    llmModel?: string;
    apiKey?: string;
  }): Promise<{ ok: boolean; message: string }>;
  getCoachSpeechAudio(text: string): Promise<string | null>;
  importPackJson(rawJson: string): Promise<ContentPackManifest>;
  clearAudioCache(scenarioId: string): Promise<{ freedBytes: number }>;
  resetProgress(scenarioId: string, track?: Track): Promise<{ ok: true }>;
  getSpiritChatHistory(): Promise<SpiritChatMessage[]>;
  sendSpiritChat(req: SpiritChatRequest): Promise<SpiritChatResponse>;
  clearSpiritChat(): Promise<{ ok: true }>;
  getProfileTraits(): Promise<SpiritProfileTrait[]>;
  addProfileTrait(content: string): Promise<SpiritProfileTrait>;
  deleteProfileTrait(id: number): Promise<{ ok: true }>;
  getPreparedDeepDiveStatus(
    scenarioId: string,
    track: Track
  ): Promise<{ ready: boolean; title?: string; generatedBy?: 'llm' | 'local' }>;
  prepareDeepDiveNow(
    scenarioId: string,
    track: Track
  ): Promise<{ prepared: boolean; content?: DeepDiveContent; message: string }>;
  openExternalUrl(url: string): Promise<void>;
}

async function callApi<T>(method: string, ...args: unknown[]): Promise<T> {
  const res = await fetch('/api/ws', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ method, args }),
  });
  const payload = (await res.json()) as { ok: boolean; result?: T; error?: string };
  if (!payload.ok) {
    throw new Error(payload.error || `API call failed: ${method}`);
  }
  return payload.result as T;
}

export const api: WordSpiritAPI = {
  getDashboard: () => callApi('getDashboard'),
  getSettings: () => callApi('getSettings'),
  saveSettings: (patch) => callApi('saveSettings', patch),
  getScenarioStages: (scenarioId) => callApi('getScenarioStages', scenarioId),
  getWordsByIds: (wordIds) => callApi('getWordsByIds', wordIds),
  getAudioDataUrl: (scenarioId, relativePath) =>
    callApi('getAudioDataUrl', scenarioId, relativePath),
  startSession: (scenarioId, track, options) =>
    callApi('startSession', scenarioId, track, options),
  markWordIntroduced: (sessionId, wordId, track) =>
    callApi('markWordIntroduced', sessionId, wordId, track),
  submitAnswer: (input) => callApi('submitAnswer', input),
  finishSession: (sessionId) => callApi('finishSession', sessionId),
  startStageTest: (scenarioId, track, stageIndex) =>
    callApi('startStageTest', scenarioId, track, stageIndex),
  evaluateStageTestAnswer: (testId, questionIndex, userAnswer, responseMs) =>
    callApi('evaluateStageTestAnswer', testId, questionIndex, userAnswer, responseMs),
  completeStageTest: (testId, records) => callApi('completeStageTest', testId, records),
  flagExample: (wordId, exampleId, reason) => callApi('flagExample', wordId, exampleId, reason),
  testModelConnection: (override) => callApi('testModelConnection', override),
  getCoachSpeechAudio: (text) => callApi('getCoachSpeechAudio', text),
  importPackJson: (rawJson) => callApi('importPackJson', rawJson),
  clearAudioCache: (scenarioId) => callApi('clearAudioCache', scenarioId),
  resetProgress: (scenarioId, track) => callApi('resetProgress', scenarioId, track),
  getSpiritChatHistory: () => callApi('getSpiritChatHistory'),
  sendSpiritChat: (req) => callApi('sendSpiritChat', req),
  clearSpiritChat: () => callApi('clearSpiritChat'),
  getProfileTraits: () => callApi('getProfileTraits'),
  addProfileTrait: (content) => callApi('addProfileTrait', content),
  deleteProfileTrait: (id) => callApi('deleteProfileTrait', id),
  getPreparedDeepDiveStatus: (scenarioId, track) =>
    callApi('getPreparedDeepDiveStatus', scenarioId, track),
  prepareDeepDiveNow: (scenarioId, track) =>
    callApi('prepareDeepDiveNow', scenarioId, track),
  openExternalUrl: async (url) => {
    window.open(url, '_blank', 'noopener,noreferrer');
  },
};
