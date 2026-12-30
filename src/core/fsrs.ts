import {
  createEmptyCard,
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card,
  type Grade,
} from 'ts-fsrs';
import type { CardMemoryState, Track } from './types';

// PRD 4.3: Default target memory retention = 0.9
const FSRS_PARAMS = generatorParameters({
  request_retention: 0.9,
  enable_fuzz: true,
});

const scheduler = fsrs(FSRS_PARAMS);

export type FsrsRatingName = 'Again' | 'Hard' | 'Good' | 'Easy';

export function ratingToGrade(name: FsrsRatingName): Grade {
  switch (name) {
    case 'Again':
      return Rating.Again;
    case 'Hard':
      return Rating.Hard;
    case 'Good':
      return Rating.Good;
    case 'Easy':
      return Rating.Easy;
  }
}

export function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

export interface RatingContext {
  firstTryCorrect: boolean;
  usedHintLevel: number;
  responseMs: number;
  recentCorrectTimes: number[];
  track: Track;
}

/**
 * PRD 4.3:
 * - Fast and direct correct (relative to user's own median response time) -> Easy
 * - Normal correct -> Good
 * - Noticeable hesitation or used hint to get it right -> Hard
 * - Wrong on first try (even if retried correctly later) -> Again
 */
export function determineFsrsRating(ctx: RatingContext): {
  rating: FsrsRatingName;
  isFast: boolean;
  isHesitated: boolean;
} {
  if (!ctx.firstTryCorrect) {
    return { rating: 'Again', isFast: false, isHesitated: false };
  }

  if (ctx.usedHintLevel > 0) {
    return { rating: 'Hard', isFast: false, isHesitated: true };
  }

  // Use user's own median once calibrated (at least 5 responses), with generous early defaults
  const baselineDefault = ctx.track === 'spelling' ? 5200 : 2800;
  const hasCalibration = ctx.recentCorrectTimes.length >= 5;
  const median = hasCalibration ? computeMedian(ctx.recentCorrectTimes) : baselineDefault;

  const fastThreshold = Math.max(ctx.track === 'spelling' ? 1800 : 900, median * 0.65);
  const hesitateThreshold = Math.max(ctx.track === 'spelling' ? 9000 : 4800, median * 1.65);

  if (ctx.responseMs <= fastThreshold) {
    return { rating: 'Easy', isFast: true, isHesitated: false };
  }
  if (ctx.responseMs >= hesitateThreshold) {
    return { rating: 'Hard', isFast: false, isHesitated: true };
  }
  return { rating: 'Good', isFast: false, isHesitated: false };
}

export function cardMemoryToFsrsCard(mem: CardMemoryState | null, now: Date): Card {
  if (!mem) {
    return createEmptyCard(now);
  }
  return {
    due: new Date(mem.due),
    stability: mem.stability,
    difficulty: mem.difficulty,
    elapsed_days: mem.elapsedDays,
    scheduled_days: mem.scheduledDays,
    learning_steps: mem.learningSteps,
    reps: mem.reps,
    lapses: mem.lapses,
    state: mem.state as State,
    last_review: mem.lastReview ? new Date(mem.lastReview) : undefined,
  };
}

export function isCardMastered(card: Card, track: Track): boolean {
  if (card.state !== State.Review) return false;
  if (track === 'spelling') {
    return card.scheduled_days >= 5 && card.stability >= 5;
  }
  return card.scheduled_days >= 4 && card.stability >= 4;
}

export function createInitialIntroducedCard(
  wordId: string,
  track: Track,
  now: Date = new Date()
): CardMemoryState {
  const empty = createEmptyCard(now);
  const iso = now.toISOString();
  return {
    wordId,
    track,
    due: iso,
    stability: empty.stability,
    difficulty: empty.difficulty,
    elapsedDays: empty.elapsed_days,
    scheduledDays: empty.scheduled_days,
    learningSteps: empty.learning_steps,
    reps: empty.reps,
    lapses: empty.lapses,
    state: empty.state,
    lastReview: null,
    introducedAt: iso,
    totalAttempts: 0,
    correctFirstTry: 0,
    lastResponseMs: null,
    mastered: false,
  };
}

export function scheduleCardReview(
  existing: CardMemoryState | null,
  wordId: string,
  track: Track,
  ratingName: FsrsRatingName,
  responseMs: number,
  now: Date = new Date()
): { updated: CardMemoryState; scheduledDays: number } {
  const fsrsCard = cardMemoryToFsrsCard(existing, now);
  const grade = ratingToGrade(ratingName);
  const result = scheduler.next(fsrsCard, now, grade);
  const nextCard = result.card;

  const updated: CardMemoryState = {
    wordId,
    track,
    due: nextCard.due.toISOString(),
    stability: Number(nextCard.stability.toFixed(4)),
    difficulty: Number(nextCard.difficulty.toFixed(4)),
    elapsedDays: nextCard.elapsed_days,
    scheduledDays: nextCard.scheduled_days,
    learningSteps: nextCard.learning_steps,
    reps: nextCard.reps,
    lapses: nextCard.lapses,
    state: nextCard.state,
    lastReview: now.toISOString(),
    introducedAt: existing?.introducedAt ?? now.toISOString(),
    totalAttempts: (existing?.totalAttempts ?? 0) + 1,
    correctFirstTry: (existing?.correctFirstTry ?? 0) + (ratingName !== 'Again' ? 1 : 0),
    lastResponseMs: Math.round(responseMs),
    mastered: isCardMastered(nextCard, track),
  };

  return {
    updated,
    scheduledDays: nextCard.scheduled_days,
  };
}

/**
 * Weakness score used for weighted sampling in stage tests.
 * Higher score = weaker memory (lapses, low stability, low accuracy, overdue).
 */
export function computeWeaknessWeight(mem: CardMemoryState | undefined, nowMs: number): number {
  if (!mem) return 2.5;
  let weight = 1.0;
  weight += mem.lapses * 1.4;
  if (mem.state === State.Relearning || mem.state === State.Learning) {
    weight += 1.2;
  }
  if (mem.stability < 3) {
    weight += 1.0;
  }
  if (mem.totalAttempts > 0) {
    const acc = mem.correctFirstTry / mem.totalAttempts;
    weight += (1 - acc) * 1.8;
  }
  const dueMs = new Date(mem.due).getTime();
  if (dueMs <= nowMs) {
    weight += 0.9;
  }
  return Math.max(0.5, weight);
}
