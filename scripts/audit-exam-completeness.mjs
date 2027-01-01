import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const manifestPath = path.join(ROOT, 'scripts/exam-manifest.json');
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));

const errors = [];

for (const subj of manifest.subjects) {
  const fullPath = path.join(ROOT, subj.file);
  if (!fs.existsSync(fullPath)) {
    errors.push(`Missing subject file: ${subj.file}`);
    continue;
  }
  const src = fs.readFileSync(fullPath, 'utf8');
  const lines = src.split('\n');

  // Gate A: Minimum SVG count & required past-paper keys
  const svgCount = (src.match(/<svg\b/g) || []).length;
  if (svgCount < subj.minSvgs) {
    errors.push(`${subj.file}: expected at least ${subj.minSvgs} <svg> elements, found ${svgCount}`);
  }
  for (const key of subj.requiredPaperKeys) {
    if (!src.includes(`'${key}'`) && !src.includes(`"${key}"`)) {
      errors.push(`${subj.file}: missing required paper key '${key}'`);
    }
  }

  // Gate B: Required figure labels & proximity SVG check (+/- 100 lines)
  for (const fig of subj.requiredFigures) {
    if (!src.includes(fig)) {
      errors.push(`${subj.file}: missing required figure reference '${fig}'`);
      continue;
    }
    const matchingLines = [];
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].includes(fig)) matchingLines.push(i);
    }
    const anyHasSvgNearby = matchingLines.some(idx => {
      const slice = lines.slice(Math.max(0, idx - 100), Math.min(lines.length, idx + 100)).join('\n');
      return /<svg\b/.test(slice);
    });
    if (!anyHasSvgNearby) {
      errors.push(`${subj.file}: references '${fig}' but no <svg> diagram exists within ±100 lines`);
    }
  }

  // Gate C: Duplicate SVG element id check
  const svgBlocks = src.match(/<svg[\s\S]*?<\/svg>/g) || [];
  for (let i = 0; i < svgBlocks.length; i++) {
    const ids = [...svgBlocks[i].matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
    const seen = new Set();
    for (const id of ids) {
      if (seen.has(id)) {
        errors.push(`${subj.file}: duplicate SVG element id="${id}" in SVG #${i + 1}`);
      }
      seen.add(id);
    }
  }
}

// Gate D: CON4318 Section B Question B1 (AY 2024/25) Exact Parity Checklist
const c4318 = fs.readFileSync(path.join(ROOT, 'con4318.html'), 'utf8');
const b1Required = [
  { label: 'Fig. B.1 SVG container (id="figB1Svg")', pattern: /id="figB1Svg"/ },
  { label: 'Fig. B.1 caption', pattern: /Fig\.\s*B\.1\s+Typical Layout of Soffit Form/ },
  { label: 'Section A-A SVG container (id="secAASvg")', pattern: /id="secAASvg"/ },
  { label: 'Slab dimensions template (slabWm × slabLm)', pattern: /\$\{slabWm\}\s*m\s*×\s*\$\{slabLm\}\s*m/ },
  { label: 'Primary bearers length template (slabLm m in length)', pattern: /\$\{slabLm\}\s*m in length/ },
  { label: 'Sub-question (i) 4 marks', pattern: /\(i\)[\s\S]{0,200}4 marks/ },
  { label: 'Sub-question (ii) a/b/c 7 marks each', pattern: /\(7 marks\)[\s\S]{0,200}\(7 marks\)[\s\S]{0,200}\(7 marks\)/ },
  { label: 'Section A-A 4 props (3 bays × 1500 mm)', pattern: /\[90,\s*230,\s*370,\s*510\]/ },
  { label: 'AY 23/24 B2 Secondary Bearers exact Mp=2.500 & Vp=10.80', pattern: /Secondary Bearers', s: 0\.5, L: 1\.0, Mp: 2\.500, Vp: 10\.80/ },
  { label: 'AY 23/24 B2 Primary Bearers exact Mp=12.56 & Vp=20.5', pattern: /Primary Bearers', s: 1\.0, L: 2\.0, Mp: 12\.56, Vp: 20\.5/ },
  { label: 'AY 24/25 & 23/24 A1 exact 2.75 trucks × 5 m³', pattern: /loadsHr = 2\.75; loadVol = 5;/ },
  { label: 'Scaffold Page 6 formula & B4 essay reference card', pattern: /id="b4EssayRef"/ },
];

for (const req of b1Required) {
  if (!req.pattern.test(c4318)) {
    errors.push(`con4318.html B1 omission detected: missing ${req.label}`);
  }
}

// Gate E: CON4342 Physical Sanity (hw <= h on all slope slices) & AY 24/25 + 25/26 Official Parity
const c4342 = fs.readFileSync(path.join(ROOT, 'con4342.html'), 'utf8');
const sliceRegex = /\{\s*no:\s*(\d+),\s*b:\s*([\d.]+),\s*h:\s*([\d.]+),\s*hw:\s*([\d.]+),\s*a:\s*(-?[\d.]+)\s*\}/g;
let sliceMatches = 0;
for (const m of c4342.matchAll(sliceRegex)) {
  sliceMatches++;
  const h = Number(m[3]);
  const hw = Number(m[4]);
  if (hw > h + 1e-9) {
    errors.push(`con4342.html physical violation: Slice #${m[1]} has hw (${hw}) > h (${h})!`);
  }
}
if (sliceMatches < 10) {
  errors.push(`con4342.html: expected >= 10 slope slice definitions for hw<=h audit, found ${sliceMatches}`);
}
const c4342Required = [
  { label: 'Topic 5 AY 24/25 Q.1(a) Triaxial', pattern: /Q\.1 \(a\) — UU Triaxial Test p'-q' Plot \(AY 2024\/25/ },
  { label: 'Topic 5 AY 25/26 Q.1(a) Triaxial Mohr Circle', pattern: /Q\.1 \(a\) — UU Triaxial Test Mohr Circle Method \(AY 2025\/26/ },
  { label: 'Topic 4 Q.5 Essay Reference Card', pattern: /id="q5EssayRef"/ },
  { label: 'Topic 6 AY 25/26 Q.3(d) 1D Consolidation Assumptions', pattern: /id="q3dLogTimeRef"/ },
  { label: 'Topic 6 AY 24/25 Q.3(d) Two Phases of Consolidation', pattern: /id="q3dRootTimeRef"/ },
];
for (const req of c4342Required) {
  if (!req.pattern.test(c4342)) {
    errors.push(`con4342.html omission detected: missing ${req.label}`);
  }
}

// Gate F: CON4334 AY 2025/26 Official Parity Checklist (AQ.1, BQ.2a/b, BQ.3, BQ.4 + FPS Labels)
const c4334 = fs.readFileSync(path.join(ROOT, 'con4334.html'), 'utf8');
const c4334Required = [
  { label: 'AQ.1(b) 2-mark deficiency rectification card', pattern: /id="aq1bDeficiencyRef"/ },
  { label: 'Figure BQ2a Section A-A diagram', pattern: /Figure BQ2a[\s\S]{0,1200}Section A-A/ },
  { label: 'Figure BQ2b 533×210×122 UB weld diagram', pattern: /Figure BQ2b — 鋼托架角銲道 \(533×210×122 UB\)/ },
  { label: 'Figure BQ3 eccentric UC column diagram', pattern: /Figure BQ3 — 偏心受壓鋼柱斷面/ },
  { label: 'Figure BQ4 8m LTB beam diagram', pattern: /Figure BQ4 — 簡支鋼梁 A–B–C–D–E/ },
  { label: 'BQ.4(d) m_LT 0.90 vs 0.903 comparison note', pattern: /線性查表 m_LT = 0\.90.*0\.903/ },
  { label: 'CalcSheet34 3-stage KaTeX engine + Unity Check + Step Reveal', pattern: /id="btnRevealStepByStep"[\s\S]{0,500}id="btnRevealFullSteps"[\s\S]{0,500}完整答題簿逐步列式詳解/ },
  { label: 'FPS dropdown corrected Prog 2A–4 labels', pattern: /4334P2A — CON4334 BQ\.2A 雙角鋼螺栓＋托架銲道[\s\S]{0,300}4334P4 — CON4334 BQ\.4 鋼梁側向扭轉挫屈/ },
];
for (const req of c4334Required) {
  if (!req.pattern.test(c4334)) {
    errors.push(`con4334.html omission detected: missing ${req.label}`);
  }
}

if (errors.length > 0) {
  console.error('FAIL [audit:completeness]:');
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}

console.log(`PASS [audit:completeness]: Verified ${manifest.subjects.length} subjects, all manifest paper keys, figure-SVG proximity, SVG ID uniqueness, and CON4318 B1 parity.`);
