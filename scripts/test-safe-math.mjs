import assert from 'node:assert/strict';
import { safeEvalMath } from '../src/shared/safe-math.js';

const approx = (actual, expected, eps = 1e-9, label = '') => {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `${label}: expected ${expected}, got ${actual}`
  );
};

// 1. Basic arithmetic & precedence
approx(safeEvalMath('2 + 3 * 4'), 14, 1e-12, 'precedence');
approx(safeEvalMath('(2 + 3) * 4'), 20, 1e-12, 'parens');
approx(safeEvalMath('2 ** 3 ** 2'), 512, 1e-12, 'right-assoc power');
approx(safeEvalMath('2 ** -3'), 0.125, 1e-12, 'negative exponent');
approx(safeEvalMath('-2 ** 2'), -4, 1e-12, 'unary minus over power');
approx(safeEvalMath('(-2) ** 2'), 4, 1e-12, 'paren neg power');
approx(safeEvalMath('1.5e-3 * 2E+3'), 3, 1e-12, 'scientific notation');

// 2. Casio DEG trig & Math functions
approx(safeEvalMath('__sin(30)'), 0.5, 1e-12, 'sin 30 deg');
approx(safeEvalMath('__cos(60)'), 0.5, 1e-12, 'cos 60 deg');
approx(safeEvalMath('__tan(45)'), 1, 1e-12, 'tan 45 deg');
approx(safeEvalMath('__asin(0.5)'), 30, 1e-9, 'asin 0.5 deg');
approx(safeEvalMath('Math.sqrt(16) + Math.cbrt(27)'), 7, 1e-12, 'sqrt + cbrt');
approx(safeEvalMath('Math.log10(1000) + Math.log(Math.E)'), 4, 1e-12, 'log10 + ln');
approx(safeEvalMath('Math.abs(-12.5)'), 12.5, 1e-12, 'abs');

// 3. Variables (CON4334 PRGM interpreter)
approx(
  safeEvalMath('(10 * A) / (D * M) + Math.sqrt(B ** 2 + C ** 2)', {
    A: 5, B: 3, C: 4, D: 2, M: 5, X: 0, Y: 0
  }),
  10,
  1e-12,
  'register variables'
);

// 4. Security: injection attempts MUST throw
const badPayloads = [
  'process.exit(1)',
  'alert(1)',
  'window.location',
  'constructor.constructor("return this")()',
  '__proto__',
  '1; 2',
  'Math.random()',
  'eval("1+1")',
  '1/0',
  'Math.sqrt(-1)',
];

for (const payload of badPayloads) {
  assert.throws(
    () => safeEvalMath(payload, { A: 1 }),
    `Expected security/math error for payload: ${payload}`
  );
}

console.log(`PASS: All ${14 + badPayloads.length} safe-math unit & security tests passed!`);
