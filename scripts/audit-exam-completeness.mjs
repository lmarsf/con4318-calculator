import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SUBJECTS = ['con4318.html', 'con4334.html', 'con4342.html', 'con4388.html'];

const errors = [];
const warnings = [];

for (const file of SUBJECTS) {
  const fullPath = path.join(ROOT, file);
  if (!fs.existsSync(fullPath)) {
    errors.push(`Missing subject file: ${file}`);
    continue;
  }
  const src = fs.readFileSync(fullPath, 'utf8');

  // 1. Every subject referencing "Fig." or "Section A-A" must include inline <svg> figures
  const figRefs = src.match(/Fig\.\s*[A-Z0-9]+(?:\.[0-9]+)?/g) || [];
  const svgCount = (src.match(/<svg\b/g) || []).length;
  if (figRefs.length > 0 && svgCount === 0) {
    errors.push(`${file}: references ${figRefs.join(', ')} but contains zero <svg> diagrams`);
  }

  // 2. Check for duplicate id="..." inside SVG blocks
  const svgBlocks = src.match(/<svg[\s\S]*?<\/svg>/g) || [];
  for (let i = 0; i < svgBlocks.length; i++) {
    const ids = [...svgBlocks[i].matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
    const seen = new Set();
    for (const id of ids) {
      if (seen.has(id)) {
        errors.push(`${file}: duplicate SVG element id="${id}" in SVG #${i + 1}`);
      }
      seen.add(id);
    }
  }
}

// 3. CON4318 Section B Question B1 (AY 2024/25) Anti-Omission Checklist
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
];

for (const req of b1Required) {
  if (!req.pattern.test(c4318)) {
    errors.push(`con4318.html B1 omission detected: missing ${req.label}`);
  }
}

if (warnings.length > 0) {
  console.warn('WARN [audit:completeness]:');
  for (const w of warnings) console.warn('  -', w);
}

if (errors.length > 0) {
  console.error('FAIL [audit:completeness]:');
  for (const e of errors) console.error('  -', e);
  process.exit(1);
}

console.log('PASS [audit:completeness]: All 4 subjects passed figure-reference & B1 anti-omission checks.');
