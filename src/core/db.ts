import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs, { type Database, type SqlJsStatic } from 'sql.js';
import type {
  CardMemoryState,
  ContentPack,
  ContentPackManifest,
  DeepDiveContent,
  SpiritChatMessage,
  SpiritProfileTrait,
  StageDefinition,
  StageProgress,
  Track,
  UserSettings,
  WordEntry,
} from './types';

let sqlJsPromise: Promise<SqlJsStatic> | null = null;
const currentDir = path.dirname(fileURLToPath(import.meta.url));

function getSqlJs(): Promise<SqlJsStatic> {
  if (!sqlJsPromise) {
    sqlJsPromise = initSqlJs({
      locateFile: (file) => {
        const candidates = [
          path.join(process.cwd(), 'node_modules', 'sql.js', 'dist', file),
          path.join(currentDir, '..', '..', 'node_modules', 'sql.js', 'dist', file),
        ];
        for (const candidate of candidates) {
          if (fs.existsSync(candidate)) {
            return candidate;
          }
        }
        return file;
      },
    });
  }
  return sqlJsPromise;
}

export const DEFAULT_SETTINGS: UserSettings = {
  activeScenarioId: 'original-reading',
  activeTrack: 'recognition',
  voiceAccent: 'en-US',
  spellingHintIntensity: 'standard',
  newWordsPerSession: 20,
  dailyGoalWords: 30,
  muted: false,
  coachIntensity: 'balanced',
  coachName: '林屿',
  llmBaseUrl: 'https://api.openai.com/v1',
  llmModel: 'gpt-4o-mini',
  ttsModel: 'tts-1',
  ttsVoice: 'nova',
  enableOnlineCoachTts: false,
  hasApiKey: false,
};

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS user_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS content_packs (
  pack_id TEXT PRIMARY KEY,
  scenario_id TEXT NOT NULL UNIQUE,
  version TEXT NOT NULL,
  checksum TEXT NOT NULL,
  manifest_json TEXT NOT NULL,
  pack_dir TEXT NOT NULL,
  installed_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS stages (
  stage_id TEXT PRIMARY KEY,
  scenario_id TEXT NOT NULL,
  stage_index INTEGER NOT NULL,
  title TEXT NOT NULL,
  difficulty_band TEXT NOT NULL,
  reading_material_note TEXT NOT NULL,
  description TEXT NOT NULL,
  UNIQUE(scenario_id, stage_index)
);

CREATE TABLE IF NOT EXISTS words (
  word_id TEXT PRIMARY KEY,
  word TEXT NOT NULL,
  pos TEXT NOT NULL,
  phonetic_us TEXT NOT NULL,
  phonetic_uk TEXT NOT NULL,
  meaning_zh TEXT NOT NULL,
  meaning_short TEXT NOT NULL,
  syllables_json TEXT NOT NULL,
  examples_json TEXT NOT NULL,
  mnemonics_json TEXT NOT NULL,
  source_json TEXT NOT NULL,
  confusables_json TEXT,
  root_family_json TEXT,
  audio_us TEXT,
  audio_uk TEXT
);

CREATE TABLE IF NOT EXISTS stage_words (
  scenario_id TEXT NOT NULL,
  stage_index INTEGER NOT NULL,
  order_index INTEGER NOT NULL,
  word_id TEXT NOT NULL,
  PRIMARY KEY (scenario_id, stage_index, word_id)
);

CREATE TABLE IF NOT EXISTS card_memory (
  word_id TEXT NOT NULL,
  track TEXT NOT NULL,
  due TEXT NOT NULL,
  stability REAL NOT NULL,
  difficulty REAL NOT NULL,
  elapsed_days INTEGER NOT NULL,
  scheduled_days INTEGER NOT NULL,
  learning_steps INTEGER NOT NULL DEFAULT 0,
  reps INTEGER NOT NULL,
  lapses INTEGER NOT NULL,
  state INTEGER NOT NULL,
  last_review TEXT,
  introduced_at TEXT NOT NULL,
  total_attempts INTEGER NOT NULL DEFAULT 0,
  correct_first_try INTEGER NOT NULL DEFAULT 0,
  last_response_ms INTEGER,
  mastered INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (word_id, track)
);

CREATE INDEX IF NOT EXISTS idx_card_memory_track_due ON card_memory (track, due);

CREATE TABLE IF NOT EXISTS stage_progress (
  scenario_id TEXT NOT NULL,
  track TEXT NOT NULL,
  unlocked_stage INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (scenario_id, track)
);

CREATE TABLE IF NOT EXISTS review_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  word_id TEXT NOT NULL,
  track TEXT NOT NULL,
  rating TEXT NOT NULL,
  response_ms INTEGER NOT NULL,
  first_try_correct INTEGER NOT NULL,
  used_hint_level INTEGER NOT NULL DEFAULT 0,
  outcome TEXT NOT NULL,
  source_type TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_review_logs_created ON review_logs (created_at);
CREATE INDEX IF NOT EXISTS idx_review_logs_track_word ON review_logs (track, word_id);

CREATE TABLE IF NOT EXISTS sessions (
  session_id TEXT PRIMARY KEY,
  scenario_id TEXT NOT NULL,
  track TEXT NOT NULL,
  stage_index INTEGER NOT NULL,
  started_at TEXT NOT NULL,
  ended_at TEXT,
  reviewed_count INTEGER NOT NULL DEFAULT 0,
  new_count INTEGER NOT NULL DEFAULT 0,
  accuracy REAL NOT NULL DEFAULT 0,
  highlight_word TEXT,
  summary_text TEXT
);

CREATE TABLE IF NOT EXISTS stage_tests (
  test_id TEXT PRIMARY KEY,
  scenario_id TEXT NOT NULL,
  track TEXT NOT NULL,
  stage_index INTEGER NOT NULL,
  passed INTEGER NOT NULL,
  current_correct INTEGER NOT NULL,
  current_total INTEGER NOT NULL,
  prior_correct INTEGER NOT NULL,
  prior_total INTEGER NOT NULL,
  missed_json TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS coach_memory (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  layer TEXT NOT NULL,
  mem_key TEXT NOT NULL,
  content TEXT NOT NULL,
  meta_json TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_coach_memory_layer ON coach_memory (layer, created_at);

CREATE TABLE IF NOT EXISTS flagged_examples (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  word_id TEXT NOT NULL,
  example_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS prepared_deep_dives (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  scenario_id TEXT NOT NULL,
  track TEXT NOT NULL,
  content_json TEXT NOT NULL,
  generated_by TEXT NOT NULL,
  consumed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_prepared_dd_lookup ON prepared_deep_dives (scenario_id, track, consumed, id);

CREATE TABLE IF NOT EXISTS spirit_chat_messages (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  word_context TEXT,
  created_at TEXT NOT NULL
);
`;

export class WordSpiritDB {
  private db: Database;
  private dbFilePath: string | null;

  private constructor(db: Database, dbFilePath: string | null) {
    this.db = db;
    this.dbFilePath = dbFilePath;
  }

  static async open(dbFilePath: string | null): Promise<WordSpiritDB> {
    const SQL = await getSqlJs();
    let db: Database;
    if (dbFilePath && fs.existsSync(dbFilePath)) {
      const fileBuffer = fs.readFileSync(dbFilePath);
      db = new SQL.Database(new Uint8Array(fileBuffer));
    } else {
      db = new SQL.Database();
    }
    const instance = new WordSpiritDB(db, dbFilePath);
    instance.db.run(SCHEMA_SQL);
    instance.persist();
    return instance;
  }

  persist(): void {
    if (!this.dbFilePath) return;
    const dir = path.dirname(this.dbFilePath);
    fs.mkdirSync(dir, { recursive: true });
    const data = this.db.export();
    const tmpPath = `${this.dbFilePath}.tmp`;
    fs.writeFileSync(tmpPath, Buffer.from(data));
    fs.renameSync(tmpPath, this.dbFilePath);
  }

  close(): void {
    this.persist();
    this.db.close();
  }

  private queryAll<T = Record<string, unknown>>(sql: string, params: unknown[] = []): T[] {
    const stmt = this.db.prepare(sql);
    try {
      stmt.bind(params as never);
      const rows: T[] = [];
      while (stmt.step()) {
        rows.push(stmt.getAsObject() as T);
      }
      return rows;
    } finally {
      stmt.free();
    }
  }

  private queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []): T | null {
    const rows = this.queryAll<T>(sql, params);
    return rows.length > 0 ? rows[0] : null;
  }

  private execute(sql: string, params: unknown[] = []): void {
    const stmt = this.db.prepare(sql);
    try {
      stmt.bind(params as never);
      stmt.step();
    } finally {
      stmt.free();
    }
  }

  // ---- Settings ----
  getSettings(): UserSettings {
    const row = this.queryOne<{ value_json: string }>(
      `SELECT value_json FROM user_settings WHERE key = 'settings'`
    );
    if (!row) {
      return { ...DEFAULT_SETTINGS };
    }
    try {
      const parsed = JSON.parse(row.value_json) as Partial<UserSettings>;
      return { ...DEFAULT_SETTINGS, ...parsed };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  saveSettings(patch: Partial<UserSettings>): UserSettings {
    const merged = { ...this.getSettings(), ...patch };
    this.execute(
      `INSERT INTO user_settings (key, value_json) VALUES ('settings', ?)
       ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json`,
      [JSON.stringify(merged)]
    );
    this.persist();
    return merged;
  }

  // ---- Content Packs ----
  upsertContentPack(pack: ContentPack, packDir: string): void {
    const now = new Date().toISOString();
    this.db.run('BEGIN TRANSACTION');
    try {
      this.execute(
        `INSERT INTO content_packs (pack_id, scenario_id, version, checksum, manifest_json, pack_dir, installed_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(scenario_id) DO UPDATE SET
           pack_id = excluded.pack_id,
           version = excluded.version,
           checksum = excluded.checksum,
           manifest_json = excluded.manifest_json,
           pack_dir = excluded.pack_dir,
           installed_at = excluded.installed_at`,
        [
          pack.manifest.packId,
          pack.manifest.scenarioId,
          pack.manifest.version,
          pack.manifest.checksum,
          JSON.stringify(pack.manifest),
          packDir,
          now,
        ]
      );

      // Refresh stage mappings without ever touching card_memory or stage_progress!
      this.execute(`DELETE FROM stage_words WHERE scenario_id = ?`, [pack.manifest.scenarioId]);
      this.execute(`DELETE FROM stages WHERE scenario_id = ?`, [pack.manifest.scenarioId]);

      for (const stage of pack.stages) {
        this.execute(
          `INSERT INTO stages (stage_id, scenario_id, stage_index, title, difficulty_band, reading_material_note, description)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            stage.stageId,
            pack.manifest.scenarioId,
            stage.stageIndex,
            stage.title,
            stage.difficultyBand,
            stage.readingMaterialNote,
            stage.description,
          ]
        );

        stage.words.forEach((word, orderIndex) => {
          this.execute(
            `INSERT INTO words (
              word_id, word, pos, phonetic_us, phonetic_uk, meaning_zh, meaning_short,
              syllables_json, examples_json, mnemonics_json, source_json,
              confusables_json, root_family_json, audio_us, audio_uk
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(word_id) DO UPDATE SET
              word = excluded.word,
              pos = excluded.pos,
              phonetic_us = excluded.phonetic_us,
              phonetic_uk = excluded.phonetic_uk,
              meaning_zh = excluded.meaning_zh,
              meaning_short = excluded.meaning_short,
              syllables_json = excluded.syllables_json,
              examples_json = excluded.examples_json,
              mnemonics_json = excluded.mnemonics_json,
              source_json = excluded.source_json,
              confusables_json = COALESCE(excluded.confusables_json, words.confusables_json),
              root_family_json = COALESCE(excluded.root_family_json, words.root_family_json),
              audio_us = COALESCE(excluded.audio_us, words.audio_us),
              audio_uk = COALESCE(excluded.audio_uk, words.audio_uk)`,
            [
              word.wordId,
              word.word,
              word.pos,
              word.phoneticUs,
              word.phoneticUk,
              word.meaningZh,
              word.meaningShort,
              JSON.stringify(word.syllables),
              JSON.stringify(word.examples),
              JSON.stringify(word.mnemonics),
              JSON.stringify(word.source),
              word.confusables ? JSON.stringify(word.confusables) : null,
              word.rootFamily ? JSON.stringify(word.rootFamily) : null,
              word.audioUs ?? null,
              word.audioUk ?? null,
            ]
          );

          this.execute(
            `INSERT INTO stage_words (scenario_id, stage_index, order_index, word_id)
             VALUES (?, ?, ?, ?)`,
            [pack.manifest.scenarioId, stage.stageIndex, orderIndex, word.wordId]
          );
        });
      }

      // Initialize dual-track stage progress independently if missing
      for (const track of ['recognition', 'spelling'] as Track[]) {
        this.execute(
          `INSERT OR IGNORE INTO stage_progress (scenario_id, track, unlocked_stage, updated_at)
           VALUES (?, ?, 1, ?)`,
          [pack.manifest.scenarioId, track, now]
        );
      }

      this.db.run('COMMIT');
      this.persist();
    } catch (err) {
      this.db.run('ROLLBACK');
      throw err;
    }
  }

  listContentPacks(): Array<{ manifest: ContentPackManifest; packDir: string }> {
    const rows = this.queryAll<{ manifest_json: string; pack_dir: string }>(
      `SELECT manifest_json, pack_dir FROM content_packs ORDER BY scenario_id ASC`
    );
    return rows.map((r) => ({
      manifest: JSON.parse(r.manifest_json) as ContentPackManifest,
      packDir: r.pack_dir,
    }));
  }

  getContentPackRecord(
    scenarioId: string
  ): { manifest: ContentPackManifest; packDir: string } | null {
    const row = this.queryOne<{ manifest_json: string; pack_dir: string }>(
      `SELECT manifest_json, pack_dir FROM content_packs WHERE scenario_id = ?`,
      [scenarioId]
    );
    if (!row) return null;
    return {
      manifest: JSON.parse(row.manifest_json) as ContentPackManifest,
      packDir: row.pack_dir,
    };
  }

  updatePackAudioStatus(scenarioId: string, audioAvailable: boolean, audioSizeBytes: number): void {
    const rec = this.getContentPackRecord(scenarioId);
    if (!rec) return;
    const updated: ContentPackManifest = {
      ...rec.manifest,
      audioAvailable,
      audioSizeBytes,
    };
    this.execute(
      `UPDATE content_packs SET manifest_json = ? WHERE scenario_id = ?`,
      [JSON.stringify(updated), scenarioId]
    );
    this.persist();
  }

  getStages(scenarioId: string): Array<Omit<StageDefinition, 'words'>> {
    const rows = this.queryAll<{
      stage_id: string;
      stage_index: number;
      title: string;
      difficulty_band: string;
      reading_material_note: string;
      description: string;
    }>(
      `SELECT stage_id, stage_index, title, difficulty_band, reading_material_note, description
       FROM stages WHERE scenario_id = ? ORDER BY stage_index ASC`,
      [scenarioId]
    );
    return rows.map((r) => ({
      stageId: r.stage_id,
      stageIndex: Number(r.stage_index),
      title: r.title,
      difficultyBand: r.difficulty_band,
      readingMaterialNote: r.reading_material_note,
      description: r.description,
    }));
  }

  private rowToWordEntry(r: Record<string, unknown>): WordEntry {
    return {
      wordId: String(r.word_id),
      word: String(r.word),
      pos: String(r.pos),
      phoneticUs: String(r.phonetic_us),
      phoneticUk: String(r.phonetic_uk),
      meaningZh: String(r.meaning_zh),
      meaningShort: String(r.meaning_short),
      syllables: JSON.parse(String(r.syllables_json)),
      examples: JSON.parse(String(r.examples_json)),
      mnemonics: JSON.parse(String(r.mnemonics_json)),
      source: JSON.parse(String(r.source_json)),
      confusables: r.confusables_json ? JSON.parse(String(r.confusables_json)) : undefined,
      rootFamily: r.root_family_json ? JSON.parse(String(r.root_family_json)) : undefined,
      audioUs: r.audio_us ? String(r.audio_us) : undefined,
      audioUk: r.audio_uk ? String(r.audio_uk) : undefined,
    };
  }

  getWordById(wordId: string): WordEntry | null {
    const row = this.queryOne(`SELECT * FROM words WHERE word_id = ?`, [wordId]);
    return row ? this.rowToWordEntry(row) : null;
  }

  getStageWords(scenarioId: string, stageIndex: number): WordEntry[] {
    const rows = this.queryAll(
      `SELECT w.* FROM stage_words sw
       JOIN words w ON w.word_id = sw.word_id
       WHERE sw.scenario_id = ? AND sw.stage_index = ?
       ORDER BY sw.order_index ASC`,
      [scenarioId, stageIndex]
    );
    return rows.map((r) => this.rowToWordEntry(r));
  }

  getAllScenarioWords(scenarioId: string): Array<WordEntry & { stageIndex: number }> {
    const rows = this.queryAll(
      `SELECT w.*, sw.stage_index FROM stage_words sw
       JOIN words w ON w.word_id = sw.word_id
       WHERE sw.scenario_id = ?
       ORDER BY sw.stage_index ASC, sw.order_index ASC`,
      [scenarioId]
    );
    return rows.map((r) => ({
      ...this.rowToWordEntry(r),
      stageIndex: Number(r.stage_index),
    }));
  }

  // ---- Dual-track Card Memory ----
  private rowToCardMemory(r: Record<string, unknown>): CardMemoryState {
    return {
      wordId: String(r.word_id),
      track: String(r.track) as Track,
      due: String(r.due),
      stability: Number(r.stability),
      difficulty: Number(r.difficulty),
      elapsedDays: Number(r.elapsed_days),
      scheduledDays: Number(r.scheduled_days),
      learningSteps: Number(r.learning_steps ?? 0),
      reps: Number(r.reps),
      lapses: Number(r.lapses),
      state: Number(r.state),
      lastReview: r.last_review ? String(r.last_review) : null,
      introducedAt: String(r.introduced_at),
      totalAttempts: Number(r.total_attempts),
      correctFirstTry: Number(r.correct_first_try),
      lastResponseMs: r.last_response_ms != null ? Number(r.last_response_ms) : null,
      mastered: Number(r.mastered) === 1,
    };
  }

  getCardMemory(wordId: string, track: Track): CardMemoryState | null {
    const row = this.queryOne(
      `SELECT * FROM card_memory WHERE word_id = ? AND track = ?`,
      [wordId, track]
    );
    return row ? this.rowToCardMemory(row) : null;
  }

  getCardMemoriesForScenario(scenarioId: string, track: Track): Map<string, CardMemoryState> {
    const rows = this.queryAll(
      `SELECT cm.* FROM card_memory cm
       JOIN stage_words sw ON sw.word_id = cm.word_id
       WHERE sw.scenario_id = ? AND cm.track = ?`,
      [scenarioId, track]
    );
    const map = new Map<string, CardMemoryState>();
    for (const row of rows) {
      const card = this.rowToCardMemory(row);
      map.set(card.wordId, card);
    }
    return map;
  }

  upsertCardMemory(card: CardMemoryState): void {
    this.execute(
      `INSERT INTO card_memory (
        word_id, track, due, stability, difficulty, elapsed_days, scheduled_days,
        learning_steps, reps, lapses, state, last_review, introduced_at,
        total_attempts, correct_first_try, last_response_ms, mastered
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(word_id, track) DO UPDATE SET
        due = excluded.due,
        stability = excluded.stability,
        difficulty = excluded.difficulty,
        elapsed_days = excluded.elapsed_days,
        scheduled_days = excluded.scheduled_days,
        learning_steps = excluded.learning_steps,
        reps = excluded.reps,
        lapses = excluded.lapses,
        state = excluded.state,
        last_review = excluded.last_review,
        total_attempts = excluded.total_attempts,
        correct_first_try = excluded.correct_first_try,
        last_response_ms = excluded.last_response_ms,
        mastered = excluded.mastered`,
      [
        card.wordId,
        card.track,
        card.due,
        card.stability,
        card.difficulty,
        card.elapsedDays,
        card.scheduledDays,
        card.learningSteps,
        card.reps,
        card.lapses,
        card.state,
        card.lastReview,
        card.introducedAt,
        card.totalAttempts,
        card.correctFirstTry,
        card.lastResponseMs,
        card.mastered ? 1 : 0,
      ]
    );
    this.persist();
  }

  getDueCards(scenarioId: string, track: Track, nowIso: string): Array<CardMemoryState & { stageIndex: number }> {
    const rows = this.queryAll(
      `SELECT cm.*, sw.stage_index FROM card_memory cm
       JOIN stage_words sw ON sw.word_id = cm.word_id
       WHERE sw.scenario_id = ? AND cm.track = ? AND cm.due <= ?
       ORDER BY cm.due ASC`,
      [scenarioId, track, nowIso]
    );
    return rows.map((r) => ({
      ...this.rowToCardMemory(r),
      stageIndex: Number(r.stage_index),
    }));
  }

  // ---- Stage Progress ----
  getStageProgress(scenarioId: string, track: Track): StageProgress {
    const row = this.queryOne<{
      scenario_id: string;
      track: string;
      unlocked_stage: number;
      updated_at: string;
    }>(
      `SELECT * FROM stage_progress WHERE scenario_id = ? AND track = ?`,
      [scenarioId, track]
    );
    if (!row) {
      const now = new Date().toISOString();
      this.execute(
        `INSERT OR IGNORE INTO stage_progress (scenario_id, track, unlocked_stage, updated_at)
         VALUES (?, ?, 1, ?)`,
        [scenarioId, track, now]
      );
      this.persist();
      return { scenarioId, track, unlockedStage: 1, updatedAt: now };
    }
    return {
      scenarioId: row.scenario_id,
      track: row.track as Track,
      unlockedStage: Number(row.unlocked_stage),
      updatedAt: row.updated_at,
    };
  }

  setUnlockedStage(scenarioId: string, track: Track, stageIndex: number): void {
    const now = new Date().toISOString();
    this.execute(
      `INSERT INTO stage_progress (scenario_id, track, unlocked_stage, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(scenario_id, track) DO UPDATE SET
         unlocked_stage = MAX(stage_progress.unlocked_stage, excluded.unlocked_stage),
         updated_at = excluded.updated_at`,
      [scenarioId, track, stageIndex, now]
    );
    this.persist();
  }

  // ---- Review Logs & Response Time Calibration ----
  insertReviewLog(log: {
    sessionId: string;
    wordId: string;
    track: Track;
    rating: string;
    responseMs: number;
    firstTryCorrect: boolean;
    usedHintLevel: number;
    outcome: string;
    sourceType: 'session' | 'stage_test';
    createdAt?: string;
  }): void {
    this.execute(
      `INSERT INTO review_logs (
        session_id, word_id, track, rating, response_ms,
        first_try_correct, used_hint_level, outcome, source_type, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        log.sessionId,
        log.wordId,
        log.track,
        log.rating,
        Math.round(log.responseMs),
        log.firstTryCorrect ? 1 : 0,
        log.usedHintLevel,
        log.outcome,
        log.sourceType,
        log.createdAt ?? new Date().toISOString(),
      ]
    );
    this.persist();
  }

  getRecentCorrectResponseTimes(track: Track, limit = 40): number[] {
    const rows = this.queryAll<{ response_ms: number }>(
      `SELECT response_ms FROM review_logs
       WHERE track = ? AND first_try_correct = 1 AND response_ms > 200 AND response_ms < 60000
       ORDER BY id DESC LIMIT ?`,
      [track, limit]
    );
    return rows.map((r) => Number(r.response_ms));
  }

  getTodayCompletedCount(todayPrefix: string): number {
    const row = this.queryOne<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM review_logs WHERE created_at LIKE ?`,
      [`${todayPrefix}%`]
    );
    return row ? Number(row.cnt) : 0;
  }

  getLastStudyTimestamp(): string | null {
    const row = this.queryOne<{ created_at: string }>(
      `SELECT created_at FROM review_logs ORDER BY created_at DESC LIMIT 1`
    );
    return row ? row.created_at : null;
  }

  getRecentStruggleWords(track: Track, limit = 5): string[] {
    const rows = this.queryAll<{ word: string }>(
      `SELECT DISTINCT w.word FROM review_logs rl
       JOIN words w ON w.word_id = rl.word_id
       WHERE rl.track = ? AND (rl.first_try_correct = 0 OR rl.rating = 'Hard')
       ORDER BY rl.id DESC LIMIT ?`,
      [track, limit]
    );
    return rows.map((r) => r.word);
  }

  getRecentWeakWordEntries(scenarioId: string, track: Track, limit = 4): WordEntry[] {
    const rows = this.queryAll(
      `SELECT w.*, MAX(rl.id) AS last_id FROM review_logs rl
       JOIN words w ON w.word_id = rl.word_id
       JOIN stage_words sw ON sw.word_id = w.word_id AND sw.scenario_id = ?
       WHERE rl.track = ? AND (rl.first_try_correct = 0 OR rl.rating IN ('Again', 'Hard'))
       GROUP BY w.word_id
       ORDER BY last_id DESC LIMIT ?`,
      [scenarioId, track, limit]
    );
    return rows.map((r) => this.rowToWordEntry(r));
  }

  getWordPastStruggleCount(wordId: string, track: Track): number {
    const row = this.queryOne<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM review_logs
       WHERE word_id = ? AND track = ? AND (first_try_correct = 0 OR rating = 'Hard')`,
      [wordId, track]
    );
    return row ? Number(row.cnt) : 0;
  }

  // ---- Sessions & Stage Tests ----
  saveSessionRecord(rec: {
    sessionId: string;
    scenarioId: string;
    track: Track;
    stageIndex: number;
    startedAt: string;
    endedAt?: string;
    reviewedCount: number;
    newCount: number;
    accuracy: number;
    highlightWord?: string | null;
    summaryText?: string | null;
  }): void {
    this.execute(
      `INSERT INTO sessions (
        session_id, scenario_id, track, stage_index, started_at, ended_at,
        reviewed_count, new_count, accuracy, highlight_word, summary_text
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(session_id) DO UPDATE SET
        ended_at = excluded.ended_at,
        reviewed_count = excluded.reviewed_count,
        new_count = excluded.new_count,
        accuracy = excluded.accuracy,
        highlight_word = excluded.highlight_word,
        summary_text = excluded.summary_text`,
      [
        rec.sessionId,
        rec.scenarioId,
        rec.track,
        rec.stageIndex,
        rec.startedAt,
        rec.endedAt ?? null,
        rec.reviewedCount,
        rec.newCount,
        rec.accuracy,
        rec.highlightWord ?? null,
        rec.summaryText ?? null,
      ]
    );
    this.persist();
  }

  saveStageTestRecord(rec: {
    testId: string;
    scenarioId: string;
    track: Track;
    stageIndex: number;
    passed: boolean;
    currentCorrect: number;
    currentTotal: number;
    priorCorrect: number;
    priorTotal: number;
    missedWords: string[];
  }): void {
    this.execute(
      `INSERT INTO stage_tests (
        test_id, scenario_id, track, stage_index, passed,
        current_correct, current_total, prior_correct, prior_total, missed_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        rec.testId,
        rec.scenarioId,
        rec.track,
        rec.stageIndex,
        rec.passed ? 1 : 0,
        rec.currentCorrect,
        rec.currentTotal,
        rec.priorCorrect,
        rec.priorTotal,
        JSON.stringify(rec.missedWords),
        new Date().toISOString(),
      ]
    );
    this.persist();
  }

  hasPassedStageTest(scenarioId: string, track: Track, stageIndex: number): boolean {
    const row = this.queryOne<{ cnt: number }>(
      `SELECT COUNT(*) AS cnt FROM stage_tests
       WHERE scenario_id = ? AND track = ? AND stage_index = ? AND passed = 1`,
      [scenarioId, track, stageIndex]
    );
    return row ? Number(row.cnt) > 0 : false;
  }

  // ---- Coach Memory (3 Layers) & Example Flagging ----
  addCoachMemory(
    layer: 'session' | 'daily' | 'profile',
    key: string,
    content: string,
    meta?: Record<string, unknown>
  ): void {
    this.execute(
      `INSERT INTO coach_memory (layer, mem_key, content, meta_json, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [layer, key, content, meta ? JSON.stringify(meta) : null, new Date().toISOString()]
    );
    this.persist();
  }

  getCoachMemories(layer: 'session' | 'daily' | 'profile', limit = 10): Array<{
    key: string;
    content: string;
    meta: Record<string, unknown> | null;
    createdAt: string;
  }> {
    const rows = this.queryAll<{
      mem_key: string;
      content: string;
      meta_json: string | null;
      created_at: string;
    }>(
      `SELECT mem_key, content, meta_json, created_at FROM coach_memory
       WHERE layer = ? ORDER BY id DESC LIMIT ?`,
      [layer, limit]
    );
    return rows.map((r) => ({
      key: r.mem_key,
      content: r.content,
      meta: r.meta_json ? JSON.parse(r.meta_json) : null,
      createdAt: r.created_at,
    }));
  }

  flagExample(wordId: string, exampleId: string, reason: string): void {
    this.execute(
      `INSERT INTO flagged_examples (word_id, example_id, reason, created_at)
       VALUES (?, ?, ?, ?)`,
      [wordId, exampleId, reason, new Date().toISOString()]
    );
    this.persist();
  }

  getFlaggedExampleCount(): number {
    const row = this.queryOne<{ cnt: number }>(`SELECT COUNT(*) AS cnt FROM flagged_examples`);
    return row ? Number(row.cnt) : 0;
  }

  // ---- Long-Term Profile Traits (Memory Consolidation) ----
  upsertProfileTrait(
    key: string,
    content: string,
    source: 'auto_reflection' | 'chat' | 'manual'
  ): SpiritProfileTrait {
    const now = new Date().toISOString();
    const existing = this.queryOne<{ id: number }>(
      `SELECT id FROM coach_memory WHERE layer = 'profile' AND mem_key = ? LIMIT 1`,
      [key]
    );
    if (existing) {
      this.execute(
        `UPDATE coach_memory SET content = ?, meta_json = ?, created_at = ? WHERE id = ?`,
        [content.trim(), JSON.stringify({ source }), now, existing.id]
      );
      this.persist();
      return { id: Number(existing.id), key, content: content.trim(), source, updatedAt: now };
    }
    this.execute(
      `INSERT INTO coach_memory (layer, mem_key, content, meta_json, created_at)
       VALUES ('profile', ?, ?, ?, ?)`,
      [key, content.trim(), JSON.stringify({ source }), now]
    );
    const inserted = this.queryOne<{ id: number }>(
      `SELECT id FROM coach_memory WHERE layer = 'profile' AND mem_key = ? ORDER BY id DESC LIMIT 1`,
      [key]
    );
    this.persist();
    return {
      id: Number(inserted?.id ?? 0),
      key,
      content: content.trim(),
      source,
      updatedAt: now,
    };
  }

  listProfileTraits(limit = 12): SpiritProfileTrait[] {
    const rows = this.queryAll<{
      id: number;
      mem_key: string;
      content: string;
      meta_json: string | null;
      created_at: string;
    }>(
      `SELECT id, mem_key, content, meta_json, created_at FROM coach_memory
       WHERE layer = 'profile' ORDER BY created_at DESC LIMIT ?`,
      [limit]
    );
    return rows.map((r) => {
      let source: SpiritProfileTrait['source'] = 'auto_reflection';
      if (r.meta_json) {
        try {
          const parsed = JSON.parse(r.meta_json) as { source?: SpiritProfileTrait['source'] };
          if (parsed.source) source = parsed.source;
        } catch {
          // ignore
        }
      }
      return {
        id: Number(r.id),
        key: r.mem_key,
        content: r.content,
        source,
        updatedAt: r.created_at,
      };
    });
  }

  deleteProfileTrait(id: number): void {
    this.execute(`DELETE FROM coach_memory WHERE id = ? AND layer = 'profile'`, [id]);
    this.persist();
  }

  // ---- Async Pre-Generated Personalized Deep-Dives ----
  savePreparedDeepDive(
    scenarioId: string,
    track: Track,
    content: DeepDiveContent,
    generatedBy: 'llm' | 'local'
  ): void {
    // Keep only the freshest unconsumed deep-dive per (scenarioId, track)
    this.execute(
      `DELETE FROM prepared_deep_dives WHERE scenario_id = ? AND track = ? AND consumed = 0`,
      [scenarioId, track]
    );
    this.execute(
      `INSERT INTO prepared_deep_dives (scenario_id, track, content_json, generated_by, consumed, created_at)
       VALUES (?, ?, ?, ?, 0, ?)`,
      [scenarioId, track, JSON.stringify(content), generatedBy, new Date().toISOString()]
    );
    this.persist();
  }

  peekPreparedDeepDive(
    scenarioId: string,
    track: Track
  ): { content: DeepDiveContent; generatedBy: 'llm' | 'local'; createdAt: string } | null {
    const row = this.queryOne<{
      content_json: string;
      generated_by: string;
      created_at: string;
    }>(
      `SELECT content_json, generated_by, created_at FROM prepared_deep_dives
       WHERE scenario_id = ? AND track = ? AND consumed = 0
       ORDER BY id DESC LIMIT 1`,
      [scenarioId, track]
    );
    if (!row) return null;
    return {
      content: JSON.parse(row.content_json) as DeepDiveContent,
      generatedBy: row.generated_by === 'llm' ? 'llm' : 'local',
      createdAt: row.created_at,
    };
  }

  consumePreparedDeepDive(scenarioId: string, track: Track): DeepDiveContent | null {
    const row = this.queryOne<{
      id: number;
      content_json: string;
      generated_by: string;
    }>(
      `SELECT id, content_json, generated_by FROM prepared_deep_dives
       WHERE scenario_id = ? AND track = ? AND consumed = 0
       ORDER BY id DESC LIMIT 1`,
      [scenarioId, track]
    );
    if (!row) return null;
    this.execute(`UPDATE prepared_deep_dives SET consumed = 1 WHERE id = ?`, [row.id]);
    this.persist();
    const parsed = JSON.parse(row.content_json) as DeepDiveContent;
    return {
      ...parsed,
      personalized: true,
      generatedBy: row.generated_by === 'llm' ? 'llm' : 'local',
    };
  }

  // ---- Multi-Turn Spirit Chat History ----
  appendChatMessage(msg: SpiritChatMessage): void {
    this.execute(
      `INSERT INTO spirit_chat_messages (id, role, content, word_context, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [msg.id, msg.role, msg.content, msg.wordContext ?? null, msg.createdAt]
    );
    // Keep table lean (last 60 messages)
    this.execute(
      `DELETE FROM spirit_chat_messages WHERE id NOT IN (
         SELECT id FROM spirit_chat_messages ORDER BY created_at DESC LIMIT 60
       )`
    );
    this.persist();
  }

  getRecentChatMessages(limit = 24): SpiritChatMessage[] {
    const rows = this.queryAll<{
      id: string;
      role: string;
      content: string;
      word_context: string | null;
      created_at: string;
    }>(
      `SELECT id, role, content, word_context, created_at FROM spirit_chat_messages
       ORDER BY created_at DESC LIMIT ?`,
      [limit]
    );
    return rows
      .reverse()
      .map((r) => ({
        id: r.id,
        role: r.role === 'user' ? 'user' : 'assistant',
        content: r.content,
        wordContext: r.word_context,
        createdAt: r.created_at,
      }));
  }

  clearChatMessages(): void {
    this.execute(`DELETE FROM spirit_chat_messages`);
    this.persist();
  }

  /**
   * Resets learning progress for a scenario (either a single track or both tracks).
   */
  resetLearningProgress(scenarioId: string, track?: Track): void {
    const now = new Date().toISOString();
    const scenarioWords = this.getAllScenarioWords(scenarioId);
    const wordIds = scenarioWords.map((w) => w.wordId);

    this.db.run('BEGIN TRANSACTION');
    try {
      const tracksToReset: Track[] = track ? [track] : ['recognition', 'spelling'];

      for (const t of tracksToReset) {
        for (const wid of wordIds) {
          this.execute(`DELETE FROM card_memory WHERE word_id = ? AND track = ?`, [wid, t]);
          this.execute(`DELETE FROM review_logs WHERE word_id = ? AND track = ?`, [wid, t]);
        }
        this.execute(
          `INSERT INTO stage_progress (scenario_id, track, unlocked_stage, updated_at)
           VALUES (?, ?, 1, ?)
           ON CONFLICT(scenario_id, track) DO UPDATE SET
             unlocked_stage = 1,
             updated_at = excluded.updated_at`,
          [scenarioId, t, now]
        );
        this.execute(`DELETE FROM stage_tests WHERE scenario_id = ? AND track = ?`, [
          scenarioId,
          t,
        ]);
        this.execute(`DELETE FROM sessions WHERE scenario_id = ? AND track = ?`, [
          scenarioId,
          t,
        ]);
      }

      if (!track) {
        this.execute(`DELETE FROM coach_memory WHERE layer = 'daily'`);
      }

      this.db.run('COMMIT');
      this.persist();
    } catch (err) {
      this.db.run('ROLLBACK');
      throw err;
    }
  }
}
