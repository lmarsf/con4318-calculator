/**
 * Single-source-of-truth FSRS-6 DSR Spaced Repetition Scheduler
 * (official 21 default weights w0..w20 + exam deadline clamping)
 * shared across CON4318, CON4334, CON4342, and CON4388.
 */

const W = Object.freeze([
  0.212, 1.2931, 2.3065, 8.2956,
  6.4133, 0.8334, 3.0194, 0.001,
  1.8722, 0.1666, 0.796, 1.4835,
  0.0614, 0.2629, 1.6483, 0.6014,
  1.8729, 0.5425, 0.0912, 0.0658,
  0.1542,
]);

const DECAY = -W[20];
const FACTOR = Math.pow(0.9, 1 / DECAY) - 1;
const TARGET_R = 0.9;
const DAY_MS = 86400000;

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}

export function initCard(now) {
  return {
    state: 0,
    due: now || Date.now(),
    stability: 0,
    difficulty: 0,
    reps: 0,
    lapses: 0,
    lastReview: 0,
  };
}

export function retrievability(card, now) {
  if (!card || !card.stability || !card.lastReview) return 0;
  const elapsedDays = Math.max(0, ((now || Date.now()) - card.lastReview) / DAY_MS);
  return Math.pow(1 + FACTOR * (elapsedDays / card.stability), DECAY);
}

function nextIntervalDays(S) {
  const ivl = (S / FACTOR) * (Math.pow(TARGET_R, 1 / DECAY) - 1);
  return Math.max(1, Math.round(ivl));
}

function initDifficulty(rating) {
  return clamp(W[4] - Math.exp(W[5] * (rating - 1)) + 1, 1, 10);
}

function nextDifficulty(D, rating) {
  const d0Easy = initDifficulty(4);
  const delta = -W[6] * (rating - 3);
  const dNext = D + delta * ((10 - D) / 9);
  return clamp(W[7] * d0Easy + (1 - W[7]) * dNext, 1, 10);
}

export function schedule(cardIn, rating, now, deadlineMs) {
  const ts = now || Date.now();
  const c = Object.assign(initCard(ts), cardIn || {});
  let S;
  let D;
  let intervalDays;
  let due;
  let state;
  let lapses = c.lapses || 0;

  if (c.state === 0 || !c.stability) {
    S = Math.max(0.1, W[rating - 1]);
    D = initDifficulty(rating);
    if (rating === 1) {
      state = 1;
      intervalDays = 10 / 1440;
      due = ts + 10 * 60 * 1000;
    } else if (rating === 2) {
      state = 1;
      intervalDays = 0.5;
      due = ts + 12 * 3600 * 1000;
    } else {
      state = 2;
      intervalDays = nextIntervalDays(S);
      due = ts + intervalDays * DAY_MS;
    }
  } else {
    const R = retrievability(c, ts);
    D = nextDifficulty(c.difficulty || initDifficulty(3), rating);
    if (rating === 1) {
      lapses += 1;
      state = 3;
      S = Math.max(
        0.1,
        W[11] * Math.pow(D, -W[12]) * (Math.pow(c.stability + 1, W[13]) - 1) * Math.exp(W[14] * (1 - R))
      );
      intervalDays = 10 / 1440;
      due = ts + 10 * 60 * 1000;
    } else {
      state = 2;
      const hardPenalty = rating === 2 ? W[15] : 1;
      const easyBonus = rating === 4 ? W[16] : 1;
      const inc =
        Math.exp(W[8]) *
        (11 - D) *
        Math.pow(c.stability, -W[9]) *
        (Math.exp(W[10] * (1 - R)) - 1) *
        hardPenalty *
        easyBonus;
      S = Math.max(c.stability + 0.05, c.stability * (1 + inc));
      intervalDays = nextIntervalDays(S);
      due = ts + intervalDays * DAY_MS;
    }
  }

  if (deadlineMs && deadlineMs > ts + 12 * 3600 * 1000) {
    const maxDue = Math.max(ts + 12 * 3600 * 1000, deadlineMs - DAY_MS);
    if (due > maxDue) {
      due = maxDue;
      intervalDays = Math.max(0.5, (due - ts) / DAY_MS);
    }
  }

  return {
    card: {
      state,
      due,
      stability: +S.toFixed(3),
      difficulty: +D.toFixed(2),
      reps: (c.reps || 0) + 1,
      lapses,
      lastReview: ts,
    },
    intervalDays,
  };
}

export function fmtInterval(days) {
  if (days < 1 / 24) return Math.max(1, Math.round(days * 1440)) + ' 分鐘';
  if (days < 1) return Math.round(days * 24) + ' 小時';
  return Math.round(days) + ' 天';
}

export const FSRS6 = Object.freeze({
  initCard,
  retrievability,
  schedule,
  fmtInterval,
});

if (typeof window !== 'undefined') {
  window.FSRS6 = FSRS6;
}
