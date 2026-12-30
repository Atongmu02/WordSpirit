export type Track = 'recognition' | 'spelling';

export type QuestionType =
  | 'en_to_zh_choice'
  | 'context_cloze'
  | 'audio_to_meaning'
  | 'zh_to_en_spell'
  | 'dictation_spell'
  | 'letter_completion';

export type MnemonicStyle = 'root' | 'imagery' | 'story' | 'sound';

export type VoiceAccent = 'en-US' | 'en-GB';

export type HintIntensity = 'gentle' | 'standard' | 'minimal';

export type CoachIntensity = 'warm' | 'balanced' | 'quiet' | 'off';

export interface ExampleSentence {
  id: string;
  en: string;
  zh: string;
  audioFile?: string;
}

export interface MnemonicEntry {
  style: MnemonicStyle;
  label: string;
  text: string;
}

export interface SourceExcerpt {
  sentence: string;
  title: string;
  author: string;
  url: string;
  license: string;
}

export interface WordEntry {
  wordId: string; // Stable cross-version ID, e.g., "ws_reluctant"
  word: string;
  pos: string;
  phoneticUs: string;
  phoneticUk: string;
  meaningZh: string;
  meaningShort: string;
  syllables: string[];
  examples: ExampleSentence[];
  mnemonics: MnemonicEntry[];
  source: SourceExcerpt;
  confusables?: string[];
  rootFamily?: {
    root: string;
    meaning: string;
    relatedWords: Array<{ word: string; zh: string }>;
  };
  audioUs?: string;
  audioUk?: string;
}

export interface StageDefinition {
  stageIndex: number; // 1-based
  stageId: string;
  title: string;
  difficultyBand: string;
  readingMaterialNote: string;
  description: string;
  words: WordEntry[];
}

export interface ContentPackManifest {
  packId: string;
  scenarioId: string;
  scenarioName: string;
  scenarioTagline: string;
  description: string;
  version: string;
  createdAt: string;
  wordCount: number;
  stageCount: number;
  checksum: string;
  audioAvailable: boolean;
  audioSizeBytes: number;
}

export interface ContentPack {
  manifest: ContentPackManifest;
  stages: StageDefinition[];
}

export interface CardMemoryState {
  wordId: string;
  track: Track;
  due: string; // ISO string
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  state: number; // ts-fsrs State enum: 0=New, 1=Learning, 2=Review, 3=Relearning
  lastReview: string | null;
  introducedAt: string;
  totalAttempts: number;
  correctFirstTry: number;
  lastResponseMs: number | null;
  mastered: boolean;
}

export interface StageProgress {
  scenarioId: string;
  track: Track;
  unlockedStage: number; // 1-based highest unlocked stage
  updatedAt: string;
}

export interface UserSettings {
  activeScenarioId: string;
  activeTrack: Track;
  voiceAccent: VoiceAccent;
  spellingHintIntensity: HintIntensity;
  newWordsPerSession: number;
  dailyGoalWords: number;
  muted: boolean;
  coachIntensity: CoachIntensity;
  coachName: string;
  llmBaseUrl: string;
  llmModel: string;
  ttsModel: string;
  ttsVoice: string;
  enableOnlineCoachTts: boolean;
  hasApiKey: boolean;
}

export interface SessionCardItem {
  itemId: string;
  kind: 'review' | 'new_intro' | 'new_recall' | 'deep_dive';
  wordId: string;
  stageIndex: number;
  questionType?: QuestionType;
  choices?: Array<{
    value: string;
    label: string;
    revealWord?: string;
    revealMeaning?: string;
  }>;
  clozeSentence?: string;
  maskedWord?: string;
  deepDive?: DeepDiveContent;
}

export interface DeepDiveContent {
  title: string;
  focusType: 'root_family' | 'confusables';
  anchorWord: string;
  summary: string;
  items: Array<{ word: string; zh: string; note: string }>;
  personalized?: boolean;
  generatedBy?: 'llm' | 'local';
}

export interface SessionState {
  sessionId: string;
  scenarioId: string;
  track: Track;
  stageIndex: number;
  startedAt: string;
  items: SessionCardItem[];
  currentIndex: number;
  completedCount: number;
  reviewCount: number;
  newWordCount: number;
  openingMessage: string;
}

export type AnswerOutcome =
  | 'fast_correct'
  | 'normal_correct'
  | 'hesitated_correct'
  | 'hint_correct'
  | 'self_corrected'
  | 'near_miss_spelling'
  | 'wrong_first_try'
  | 'wrong_final';

export interface SpellingDiffInfo {
  isNearMiss: boolean;
  distance: number;
  expected: string;
  actual: string;
  mismatchIndex: number;
  kind: 'substitution' | 'deletion' | 'insertion' | 'transposition' | 'other';
  hintText: string;
}

export interface SubmitAnswerInput {
  sessionId: string;
  itemId: string;
  wordId: string;
  track: Track;
  userAnswer: string;
  attemptNumber: number; // 1 = first attempt, 2 = retry after clue/near-miss
  usedHintLevel: number; // 0 = none, 1..3
  responseMs: number;
  selfAssessed?: 'know' | 'fuzzy' | 'forgot';
  markUnknown?: boolean;
}

export interface SubmitAnswerResult {
  correct: boolean;
  revealAnswer: boolean;
  allowRetry: boolean;
  outcome: AnswerOutcome;
  fsrsRatingRecorded: 'Easy' | 'Good' | 'Hard' | 'Again' | null;
  nextDueIntervalDays: number | null;
  clueText?: string;
  spellingDiff?: SpellingDiffInfo;
  coachFeedback: string;
  coachTone: 'quiet' | 'warm' | 'celebrate' | 'calm';
}

export interface SessionSummary {
  sessionId: string;
  scenarioId: string;
  track: Track;
  durationSec: number;
  totalReviewed: number;
  newWordsLearned: number;
  firstTryAccuracy: number;
  highlightWord: string | null;
  storyText: string;
  nextReviewHint: string;
  stageTestReady: boolean;
  generatedBy: 'llm' | 'local';
}

export interface StageTestQuestion {
  questionIndex: number;
  wordId: string;
  stageIndex: number;
  isCurrentStage: boolean;
  questionType: QuestionType;
  choices?: Array<{ value: string; label: string }>;
  clozeSentence?: string;
  maskedWord?: string;
}

export interface StageTestSession {
  testId: string;
  scenarioId: string;
  track: Track;
  stageIndex: number;
  startedAt: string;
  questions: StageTestQuestion[];
  currentStageTotal: number;
  priorStageTotal: number;
  currentStageRequired: number;
  priorStageRequired: number;
  proctorOpening: string;
}

export interface StageTestAnswerRecord {
  questionIndex: number;
  wordId: string;
  isCurrentStage: boolean;
  userAnswer: string;
  correct: boolean;
  responseMs: number;
}

export interface StageTestResult {
  testId: string;
  scenarioId: string;
  track: Track;
  stageIndex: number;
  passed: boolean;
  currentStageCorrect: number;
  currentStageTotal: number;
  currentStageRequired: number;
  priorStageCorrect: number;
  priorStageTotal: number;
  priorStageRequired: number;
  unlockedNextStage: number | null;
  nextStagePreview: {
    stageIndex: number;
    title: string;
    difficultyBand: string;
    readingMaterialNote: string;
  } | null;
  missedCurrentWords: Array<{
    wordId: string;
    word: string;
    meaningShort: string;
    tip: string;
    userAnswer: string;
  }>;
  missedPriorWords: Array<{
    wordId: string;
    word: string;
    meaningShort: string;
    returnedToQueue: boolean;
  }>;
  coachVerdict: string;
}

export interface TrackDashboardStats {
  track: Track;
  unlockedStage: number;
  totalStages: number;
  currentStageTitle: string;
  currentStageBand: string;
  currentStageIntroduced: number;
  currentStageTotal: number;
  currentStageMastered: number;
  dueReviewCount: number;
  stageTestUnlocked: boolean;
  stageTestPassed: boolean;
  totalIntroducedAllStages: number;
  totalMasteredAllStages: number;
}

export interface DashboardData {
  activeScenario: ContentPackManifest;
  scenarios: ContentPackManifest[];
  settings: UserSettings;
  recognition: TrackDashboardStats;
  spelling: TrackDashboardStats;
  coachGreeting: string;
  recentDailyNote: string | null;
  todayCompletedCount: number;
}

export interface CoachStateSnapshot {
  coachName: string;
  coachIntensity: CoachIntensity;
  scenarioName: string;
  track: Track;
  stageIndex: number;
  todayCompleted: number;
  recentDailyNotes: string[];
  recentStruggleWords: string[];
  recentBreakthroughWords: string[];
  profileTraits: string[];
  daysSinceLastStudy: number;
  flaggedExampleCount: number;
}

export interface SpiritChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  wordContext?: string | null;
  createdAt: string;
}

export interface SpiritProfileTrait {
  id: number;
  key: string;
  content: string;
  source: 'auto_reflection' | 'chat' | 'manual';
  updatedAt: string;
}

export interface SpiritChatRequest {
  message: string;
  scenarioId: string;
  track: Track;
  currentWordId?: string | null;
}

export interface SpiritChatResponse {
  reply: string;
  mood: 'idle' | 'happy' | 'thinking';
  generatedBy: 'llm' | 'local';
  newTraitSaved?: string | null;
  history: SpiritChatMessage[];
}
