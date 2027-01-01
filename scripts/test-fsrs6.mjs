import assert from 'node:assert/strict';
import { FSRS6 } from '../src/shared/fsrs6-core.js';

const NOW = Date.UTC(2027, 0, 1, 12, 0, 0);
const DAY_MS = 86400000;

// 1. Initial card ratings (1=Again, 2=Hard, 3=Good, 4=Easy)
const r1 = FSRS6.schedule(null, 1, NOW);
const r2 = FSRS6.schedule(null, 2, NOW);
const r3 = FSRS6.schedule(null, 3, NOW);
const r4 = FSRS6.schedule(null, 4, NOW);

assert.equal(r1.card.state, 1);
assert.equal(FSRS6.fmtInterval(r1.intervalDays), '10 分鐘');
assert.equal(FSRS6.fmtInterval(r2.intervalDays), '12 小時');
assert.ok(r3.intervalDays >= 1);
assert.ok(r4.intervalDays > r3.intervalDays);

// 2. Subsequent Good review grows stability & interval
const after3Days = NOW + 3 * DAY_MS;
const R = FSRS6.retrievability(r3.card, after3Days);
assert.ok(R > 0.5 && R < 1.0, `Expected 0.5 < R < 1, got ${R}`);

const r3Next = FSRS6.schedule(r3.card, 3, after3Days);
assert.ok(r3Next.card.stability > r3.card.stability);
assert.equal(r3Next.card.reps, 2);

// 3. Lapse increments lapses and resets to relearning (state 3)
const lapse = FSRS6.schedule(r3Next.card, 1, after3Days + 5 * DAY_MS);
assert.equal(lapse.card.state, 3);
assert.equal(lapse.card.lapses, 1);
assert.equal(FSRS6.fmtInterval(lapse.intervalDays), '10 分鐘');

// 4. Exam deadline clamping caps due date to deadline - 1 day
const deadline = NOW + 4 * DAY_MS;
const clamped = FSRS6.schedule(null, 4, NOW, deadline);
assert.ok(clamped.card.due <= deadline - DAY_MS, 'Deadline clamping failed');

console.log('PASS: All FSRS-6 DSR scheduling, retrievability, lapse & deadline-clamping tests passed!');
