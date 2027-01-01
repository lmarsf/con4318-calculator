/**
 * Zero-dependency Casio fx-50FH / fx-3650P PRGM interpreter & byte-count auditor.
 * Decodes the actual encrypted PRGM strings stored in con4342.html and runs them
 * against official IVE CON4342 past papers so the real calculator code can never
 * drift out of sync with the web simulator.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'con4342.html'), 'utf8');

const keyMatch = html.match(/const CODE_XOR_KEY\s*=\s*['"]([^'"]+)['"]/);
assert.ok(keyMatch, 'CODE_XOR_KEY not found in con4342.html');
const xorKey = Buffer.from(keyMatch[1], 'utf8');

function decodeEnc(enc) {
  const raw = Buffer.from(enc, 'base64');
  const out = Buffer.alloc(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw[i] ^ xorKey[i % xorKey.length];
  return out.toString('utf8');
}

const progs = new Map();
for (const m of html.matchAll(/\{\s*id:\s*(\d+),\s*name:\s*"([^"]+)",\s*enc:\s*'([^']+)'/g)) {
  progs.set(Number(m[1]), { id: Number(m[1]), name: m[2], code: decodeEnc(m[3]) });
}
assert.equal(progs.size, 7, `Expected 7 CON4342 programs, found ${progs.size}`);

// Estimate Casio fx-50FH / fx-3650P token byte length
function countCasioBytes(code) {
  const clean = code.replace(/\s+/g, '');
  const tokens = clean.match(
    /ClrMemory|tan⁻¹\(|sin⁻¹\(|cos⁻¹\(|Goto\d|Lbl\d|tan\(|sin\(|cos\(|log\(|√\(|M\+|⇒|→|◢|≤|≥|≠|\(-\)|²|⁻¹|π|./gu
  ) || [];
  let bytes = 0;
  for (const t of tokens) {
    if (['ClrMemory', 'tan⁻¹(', 'sin⁻¹(', 'cos⁻¹(', 'Goto', 'Lbl'].some((k) => t.startsWith(k))) bytes += 2;
    else if (t === '⇒' || t === '≤' || t === '≥' || t === '≠') bytes += 2;
    else bytes += 1;
  }
  return bytes;
}

// Lightweight recursive-descent Casio COMP (DEG) expression evaluator
function evalCasioExpr(rawExpr, regs, inputs) {
  const DEG = Math.PI / 180;
  // Consume inline `?` prompts left-to-right
  let expr = rawExpr.replace(/\?/g, () => {
    assert.ok(inputs.idx < inputs.vals.length, `Ran out of inputs for inline '?' in ${rawExpr}`);
    return `(${inputs.vals[inputs.idx++]})`;
  });

  // Tokenize Casio expression
  const tokenRe =
    /\d*\.?\d+(?:e[+-]?\d+)?|tan⁻¹|sin⁻¹|cos⁻¹|tan|sin|cos|log|√|π|\(-\)|²|⁻¹|[ABCDXYM]|[+\-×÷*/()]/gi;
  const rawTokens = expr.match(tokenRe) || [];

  // Insert implicit multiplication (e.g., 2C√(B), .5(D+M)A, Xsin(A), πD, 4.905A²)
  const isValEnd = (t) =>
    /^(\d|\.)/.test(t) || /^[ABCDXYMπ]$/.test(t) || t === ')' || t === '²' || t === '⁻¹';
  const isValStart = (t) =>
    /^(\d|\.)/.test(t) ||
    /^[ABCDXYMπ]$/.test(t) ||
    t === '(' ||
    /^(sin|cos|tan|sin⁻¹|cos⁻¹|tan⁻¹|log|√)$/.test(t);

  const tokens = [];
  for (const t of rawTokens) {
    if (tokens.length > 0 && isValEnd(tokens[tokens.length - 1]) && isValStart(t)) {
      tokens.push('*');
    }
    tokens.push(t);
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const take = () => tokens[pos++];

  function parseAdd() {
    let v = parseMul();
    while (peek() === '+' || peek() === '-') {
      const op = take();
      const r = parseMul();
      v = op === '+' ? v + r : v - r;
    }
    return v;
  }

  function parseMul() {
    let v = parseUnary();
    while (peek() === '*' || peek() === '×' || peek() === '/' || peek() === '÷') {
      const op = take();
      const r = parseUnary();
      v = op === '*' || op === '×' ? v * r : v / r;
    }
    return v;
  }

  function parseUnary() {
    if (peek() === '-' || peek() === '(-)') {
      take();
      return -parseUnary();
    }
    if (peek() === '+') {
      take();
      return parseUnary();
    }
    return parsePostfix();
  }

  function parsePostfix() {
    let v = parsePrimary();
    while (peek() === '²' || peek() === '⁻¹') {
      const op = take();
      v = op === '²' ? v * v : 1 / v;
    }
    return v;
  }

  function parsePrimary() {
    const t = take();
    if (t === undefined) throw new Error(`Unexpected end in "${rawExpr}"`);
    if (t === '(') {
      const v = parseAdd();
      if (peek() === ')') take(); // Casio allows omitted trailing ')'
      return v;
    }
    if (t === 'π') return Math.PI;
    if (/^[ABCDXYM]$/.test(t)) return regs[t];
    if (/^(\d|\.)/.test(t)) return Number(t);
    const parseArg = () => (peek() === '(' ? parsePrimary() : parseUnary());
    if (t === '√') return Math.sqrt(parseArg());
    if (t === 'sin') return Math.sin(parseArg() * DEG);
    if (t === 'cos') return Math.cos(parseArg() * DEG);
    if (t === 'tan') return Math.tan(parseArg() * DEG);
    if (t === 'sin⁻¹') return Math.asin(parseArg()) / DEG;
    if (t === 'cos⁻¹') return Math.acos(parseArg()) / DEG;
    if (t === 'tan⁻¹') return Math.atan(parseArg()) / DEG;
    if (t === 'log') return Math.log10(parseArg());
    throw new Error(`Unknown Casio token "${t}" in "${rawExpr}"`);
  }

  return parseAdd();
}

function runCasioPrgm(code, inputList, maxDisps = 40) {
  const flat = code.replace(/\r?\n/g, '').trim();
  // Split into statements keeping ◢ markers attached to preceding statement
  const stmts = [];
  let buf = '';
  for (let i = 0; i < flat.length; i++) {
    const ch = flat[i];
    if (ch === ':' || ch === '◢') {
      if (buf.trim()) stmts.push({ text: buf.trim(), disp: ch === '◢' });
      buf = '';
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) stmts.push({ text: buf.trim(), disp: true });

  const labels = new Map();
  stmts.forEach((s, i) => {
    const lm = s.text.match(/^Lbl\s*(\d+)$/);
    if (lm) labels.set(lm[1], i);
  });

  const regs = { A: 0, B: 0, C: 0, D: 0, X: 0, Y: 0, M: 0 };
  const inputs = { vals: inputList, idx: 0 };
  const disps = [];
  let pc = 0;
  let steps = 0;

  while (pc < stmts.length && disps.length < maxDisps) {
    assert.ok(++steps < 5000, 'Infinite loop detected in Casio PRGM');
    let { text, disp } = stmts[pc];
    pc++;

    if (text === 'ClrMemory') {
      for (const k of Object.keys(regs)) regs[k] = 0;
      continue;
    }
    if (/^Lbl\s*\d+$/.test(text)) continue;

    // Conditional `cond⇒action`
    const condIdx = text.indexOf('⇒');
    if (condIdx !== -1) {
      const condStr = text.slice(0, condIdx);
      const actStr = text.slice(condIdx + 1);
      const cm = condStr.match(/^(.+?)(≤|≥|≠|=|<|>)(.+)$/);
      assert.ok(cm, `Invalid condition: ${condStr}`);
      const lv = evalCasioExpr(cm[1], regs, inputs);
      const rv = evalCasioExpr(cm[3], regs, inputs);
      const op = cm[2];
      const ok =
        op === '=' ? Math.abs(lv - rv) < 1e-12 :
        op === '≠' ? Math.abs(lv - rv) >= 1e-12 :
        op === '<' ? lv < rv :
        op === '>' ? lv > rv :
        op === '≤' ? lv <= rv :
        lv >= rv;
      if (!ok) continue;
      text = actStr;
    }

    const gm = text.match(/^Goto\s*(\d+)$/);
    if (gm) {
      assert.ok(labels.has(gm[1]), `Missing Lbl ${gm[1]}`);
      pc = labels.get(gm[1]);
      continue;
    }

    const pm = text.match(/^\?→([ABCDXYM])$/);
    if (pm) {
      if (inputs.idx >= inputs.vals.length) break; // clean AC stop
      regs[pm[1]] = inputs.vals[inputs.idx++];
      continue;
    }

    if (text.endsWith('M+')) {
      const expr = text.slice(0, -2) || '1';
      regs.M += evalCasioExpr(expr, regs, inputs);
      if (disp) disps.push(regs.M);
      continue;
    }

    const am = text.match(/^(.+?)→([ABCDXYM])$/);
    if (am) {
      const v = evalCasioExpr(am[1], regs, inputs);
      regs[am[2]] = v;
      if (disp) disps.push(v);
      continue;
    }

    const v = evalCasioExpr(text, regs, inputs);
    if (disp) disps.push(v);
  }
  return disps;
}

const near = (actual, expected, tol, label) => {
  assert.ok(
    Math.abs(actual - expected) <= tol,
    `${label}: got ${actual}, expected ${expected} (±${tol})`
  );
};

// 1. Audit byte counts for all 7 programs
for (const [id, p] of progs) {
  const b = countCasioBytes(p.code);
  assert.ok(b <= 360, `Prog ${id} exceeds 360-byte fx-3650P limit (${b} B)`);
  console.log(`[PRGM] Prog ${id}: ${b} B (<= 360 B OK)`);
}

// 2. Verify Prog 1 on AY 24/25 Q1(b): q=10, H1=3, gd1=18.9, c1=0, phi1=28, H2=4, gsat2=20, c2=2, phi2=34
{
  const out = runCasioPrgm(progs.get(1).code, [10, 3, 18.9, 0, 28, 4, 20, 2, 34]);
  near(out[9], 209.98, 0.2, 'Prog 1 AY24/25 Pa_tot');
  near(out[14], 396.92, 0.2, 'Prog 1 AY24/25 Pp_tot');
}

// 3. Verify Prog 2 on AY 24/25 2 Jan Q2 (Bishop, F=1.2)
{
  const out = runCasioPrgm(progs.get(2).code, [
    2, 30, 1.2,
    -15, 72, 2, 1.8,
    -5, 90, 2, 2.0,
    5, 108, 2, 2.5,
    25, 144, 2, 2.0,
    45, 108, 2, 1.8,
  ]);
  const fFinal = out[out.length - 1];
  near(fFinal, 1.693, 0.01, 'Prog 2 AY24/25 Bishop FoS');
}

// 4. Verify Prog 4 on AY 25/26 Q5 (Sand Meyerhof, D=0.508)
{
  const out = runCasioPrgm(progs.get(4).code, [0.508, 1.1, 0.8, 4, 18.9, 30, 6, 20, 36, 0, 150, 0, 3]);
  const qAll = out[out.length - 1];
  near(qAll, 669.27, 0.5, 'Prog 4 AY25/26 Sand Qall');
}

// 5. Verify Prog 5 on Test Sol Q1 (CU Triaxial -> c'=0, phi'=20)
{
  const out = runCasioPrgm(progs.get(5).code, [260, 175, 90, 495, 270, 232, 780, 465, 330, 0]);
  near(out[out.length - 2], 20.0, 0.2, "Prog 5 Test Sol Q1 phi'");
  near(out[out.length - 1], 0.0, 1.0, "Prog 5 Test Sol Q1 c'");
}

// 6. Verify Prog 6 on:
//    (a) AY 25/26 2 Jan Q3 (Log-Time, AC stop after k)
{
  const out = runCasioPrgm(progs.get(6).code, [20, 7.6, 5.39, 120, 2, -6.48]);
  near(out[0], 0.0094475, 1e-5, 'Prog 6 AY25/26 H_dr');
  near(out[1], 1.419, 0.01, 'Prog 6 AY25/26 c_v');
  near(out[2], 9.208e-4, 5e-6, 'Prog 6 AY25/26 m_v');
  near(out[3], 4.06e-10, 5e-12, 'Prog 6 AY25/26 k');
}
//    (b) Test Sol Q3 (Root-Time + optional Part (d) U=75% & 90% loop!)
{
  const out = runCasioPrgm(progs.get(6).code, [20, 20, 17.7, 250, 2, 4.9, 10, 0, 10, 75, 90]);
  near(out[1], 1.649, 0.01, 'Prog 6 Test Sol Q3 c_v');
  near(out[3], 2.36e-10, 5e-12, 'Prog 6 Test Sol Q3 k');
  near(out[5], 0.4767, 0.005, 'Prog 6 Test Sol Q3 Tv(75%)');
  near(out[6], 28.9, 0.5, 'Prog 6 Test Sol Q3 t(75%)');
  near(out[7], 0.848, 0.005, 'Prog 6 Test Sol Q3 Tv(90%)');
  near(out[8], 51.4, 0.5, 'Prog 6 Test Sol Q3 t(90%)');
}
//    (c) AY 16/17 2NC 09 (Log-Time + negative -S_t = -0.10 auto-conversion!)
{
  const out = runCasioPrgm(progs.get(6).code, [15.99, 5.0, 2.61, 215, 2, -11.8, 10, 50, 10, -0.1]);
  near(out[3], 1.033e-10, 5e-12, 'Prog 6 1617_2nc09 k (correct SI)');
  near(out[4], 0.3476, 0.002, 'Prog 6 1617_2nc09 S_field');
  near(out[6], 13.6, 0.4, 'Prog 6 1617_2nc09 t(0.10m)');
}

console.log('PASS: All 7 CON4342 Casio PRGM bytecode & byte-limit tests passed!');

// ============================================================================
// Multi-Subject Casio fx-50FH / fx-3650P PRGM Integrity & 360-Byte Audit
// Covers ALL 20 encrypted PRGMs across CON4318 (4), CON4334 (5), CON4342 (7), CON4388 (4)
// ============================================================================
const SUBJECT_PRGM_EXPECT = [
  { file: 'con4318.html', expected: 4 },
  { file: 'con4334.html', expected: 5 },
  { file: 'con4342.html', expected: 7 },
  { file: 'con4388.html', expected: 4 },
];

let totalAudited = 0;
for (const { file, expected } of SUBJECT_PRGM_EXPECT) {
  const src = fs.readFileSync(path.join(root, file), 'utf8');
  const km = src.match(/const CODE_XOR_KEY\s*=\s*['"]([^'"]+)['"]/);
  assert.ok(km, `CODE_XOR_KEY missing in ${file}`);
  const xk = Buffer.from(km[1], 'utf8');
  const encMatches = [...src.matchAll(/enc:\s*['"]([A-Za-z0-9+/=]{20,})['"]/g)];
  assert.equal(encMatches.length, expected, `${file}: expected ${expected} PRGMs, found ${encMatches.length}`);

  encMatches.forEach((em, idx) => {
    const raw = Buffer.from(em[1], 'base64');
    const out = Buffer.alloc(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = raw[i] ^ xk[i % xk.length];
    const code = out.toString('utf8');
    assert.ok(!code.includes('\uFFFD'), `${file} Prog #${idx + 1} decoded with corrupt UTF-8`);
    const bytes = countCasioBytes(code);
    assert.ok(bytes > 20 && bytes <= 360, `${file} Prog #${idx + 1} byte count ${bytes} B out of bounds (21..360 B)`);

    // Verify every Goto N target has a matching Lbl N
    const lbls = new Set([...code.matchAll(/Lbl\s*(\d+)/g)].map((m) => m[1]));
    for (const gm of code.matchAll(/Goto\s*(\d+)/g)) {
      assert.ok(lbls.has(gm[1]), `${file} Prog #${idx + 1}: Goto ${gm[1]} has no matching Lbl ${gm[1]}`);
    }
    totalAudited++;
    if (file !== 'con4342.html') {
      console.log(`[PRGM] ${file} #${idx + 1}: ${bytes} B (<= 360 B, Goto/Lbl OK)`);
    }
  });
}
assert.equal(totalAudited, 20, `Expected 20 total Casio PRGMs across 4 subjects, audited ${totalAudited}`);
console.log(`PASS: All ${totalAudited} Casio PRGMs across 4 subjects passed XOR decode, Goto/Lbl & <=360B byte-limit audits!`);
