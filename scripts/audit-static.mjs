import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { renderHtmlPartials } from './vite-html-partials.mjs';

const root = process.cwd();
const htmlFiles = ['index.html', 'con4318.html', 'con4334.html', 'con4342.html', 'con4388.html'];
const requiredPublicAssets = [
  'public/icon.svg',
  'public/apple-touch-icon.png',
  'public/pwa-192x192.png',
  'public/pwa-512x512.png',
  'public/pwa-maskable-512x512.png',
];
const requiredPartials = ['casio-lcd-strip', 'casio-keypad', 'toast-ghost'];
let errors = 0;

for (const asset of requiredPublicAssets) {
  const full = path.join(root, asset);
  if (!fs.existsSync(full) || fs.statSync(full).size < 100) {
    console.error(`[FAIL] Missing or empty PWA asset: ${asset}`);
    errors++;
  }
}

// 18a. Verify shared HTML partials & Lighthouse CI config
for (const pName of requiredPartials) {
  const pFull = path.join(root, 'src', 'partials', `${pName}.html`);
  if (!fs.existsSync(pFull) || fs.statSync(pFull).size < 50) {
    console.error(`[FAIL] Missing or empty HTML partial: src/partials/${pName}.html`);
    errors++;
  }
}
try {
  const lh = JSON.parse(fs.readFileSync(path.join(root, 'lighthouserc.json'), 'utf8'));
  if (lh?.ci?.collect?.staticDistDir !== './dist') {
    console.error('[FAIL] lighthouserc.json must set ci.collect.staticDistDir to "./dist"');
    errors++;
  }
} catch (err) {
  console.error(`[FAIL] Invalid or missing lighthouserc.json: ${err.message}`);
  errors++;
}

// Check #19a. Enforce Modern HTML5 baseline (MPA @view-transition, ARIA live toast, idb-keyval)
const mainCss = fs.readFileSync(path.join(root, 'src', 'styles', 'main.css'), 'utf8');
if (!mainCss.includes('@view-transition')) {
  console.error('[FAIL] Missing @view-transition in src/styles/main.css');
  errors++;
}
const toastPartial = fs.readFileSync(path.join(root, 'src', 'partials', 'toast-ghost.html'), 'utf8');
if (!toastPartial.includes('role="status"') || !toastPartial.includes('aria-live="polite"')) {
  console.error('[FAIL] Missing ARIA live region attributes in src/partials/toast-ghost.html');
  errors++;
}
const pkgJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
if (!pkgJson?.dependencies?.['idb-keyval']) {
  console.error('[FAIL] Missing idb-keyval dependency in package.json');
  errors++;
}

// Check #20. Enforce Phase 9 zero-inline #btnShareCalcState + native Popover API in html5-enhance.js
const lcdPartial = fs.readFileSync(path.join(root, 'src', 'partials', 'casio-lcd-strip.html'), 'utf8');
if (!lcdPartial.includes('id="btnShareCalcState"') || /id="btnShareCalcState"[^>]*onclick=/i.test(lcdPartial)) {
  console.error('[FAIL] Missing zero-inline #btnShareCalcState in src/partials/casio-lcd-strip.html');
  errors++;
}
const html5Js = fs.readFileSync(path.join(root, 'src', 'shared', 'html5-enhance.js'), 'utf8');
if (!html5Js.includes("setAttribute('popover', 'auto')") || !html5Js.includes("setAttribute('role', 'dialog')")) {
  console.error('[FAIL] Missing native Popover API or ARIA dialog enhancement in src/shared/html5-enhance.js');
  errors++;
}

// Check #21. Enforce Phase 10 Scenario UX Toolbar (zero inline onclick) & Mobile Thumb Bar CSS
if (!lcdPartial.includes('id="iveUxToolbar"') || !lcdPartial.includes('id="btnSwapHand"') || !lcdPartial.includes('id="btnCycleFontScale"')) {
  console.error('[FAIL] Missing Phase 10 #iveUxToolbar controls in src/partials/casio-lcd-strip.html');
  errors++;
}
const wsCss = fs.readFileSync(path.join(root, 'src', 'styles', 'exam-workspace.css'), 'utf8');
if (!wsCss.includes('data-calc-side="right"') || !wsCss.includes('#iveMobileThumbBar')) {
  console.error('[FAIL] Missing Phase 10 handedness/mobile-thumb-bar CSS in src/styles/exam-workspace.css');
  errors++;
}

// Check #22. Enforce ZERO inline on*= event handlers across all src/partials/*.html (CSP hardening Stage 1)
for (const pName of requiredPartials) {
  const pContent = fs.readFileSync(path.join(root, 'src', 'partials', `${pName}.html`), 'utf8');
  if (/\son[a-z]+\s*=/i.test(pContent)) {
    console.error(`[FAIL] Inline event handler found in src/partials/${pName}.html (must use data-calc-* Event Delegation)`);
    errors++;
  }
}

for (const file of htmlFiles) {
  const full = path.join(root, file);
  const rawSrc = fs.readFileSync(full, 'utf8');
  let src = rawSrc;
  try {
    src = renderHtmlPartials(rawSrc, file, root);
  } catch (err) {
    console.error(`[FAIL] Partial expansion error in ${file}: ${err.message}`);
    errors++;
  }
  const subjectMatch = file.match(/^con(\d{4})\.html$/);
  const subjectCode = subjectMatch ? subjectMatch[1] : null;

  // 18b. Enforce shared HTML partials + zero inline <style> on 4318/4342/4388
  if (file === 'con4318.html' || file === 'con4342.html' || file === 'con4388.html') {
    for (const pName of requiredPartials) {
      if (!rawSrc.includes(`{{> ${pName}}}`)) {
        console.error(`[FAIL] Missing '{{> ${pName}}}' partial include in ${file}`);
        errors++;
      }
    }
    if (/\{\{>|\{\{\s*(?:brandColor|brandSubtitle|lcdInitialTop|dispLabelColor|altFnBtn)/.test(src)) {
      console.error(`[FAIL] Unresolved Handlebars token left in expanded ${file}`);
      errors++;
    }
    if (/<style[\s>]/i.test(src)) {
      console.error(`[FAIL] Inline <style> tag still present in ${file} (must live in /src/styles/exam-workspace.css)`);
      errors++;
    }
  }

  // 1. Validate all inline <script> blocks with vm.Script
  const scriptRe = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
  let idx = 0;
  let m;
  while ((m = scriptRe.exec(src)) !== null) {
    idx++;
    try {
      new vm.Script(m[1], { filename: `${file}#script-${idx}` });
    } catch (err) {
      console.error(`[FAIL] Syntax error in ${file} script #${idx}: ${err.message}`);
      errors++;
    }
  }

  // 2. Forbid new Function, direct eval(, Tailwind CDN JIT, and inline ipify duplication
  if (/\bnew\s+Function\s*\(/.test(src)) {
    console.error(`[FAIL] Found 'new Function(' in ${file}`);
    errors++;
  }
  if (/(?<![A-Za-z0-9_$.])eval\s*\(/.test(src)) {
    console.error(`[FAIL] Found direct 'eval(' in ${file}`);
    errors++;
  }
  if (src.includes('cdn.tailwindcss.com')) {
    console.error(`[FAIL] Found runtime Tailwind CDN in ${file}`);
    errors++;
  }
  if (src.includes('api.ipify.org?format=')) {
    console.error(`[FAIL] Found duplicated inline ipify call in ${file} (must use /src/shared/visit-tracker.js)`);
    errors++;
  }

  // 3. Enforce shared modules & Apple Touch Icon
  for (const req of ['/src/shared/pwa-register.js', '/src/shared/license-core.js', '/src/shared/visit-tracker.js', '/apple-touch-icon.png']) {
    if (!src.includes(req)) {
      console.error(`[FAIL] Missing '${req}' in ${file}`);
      errors++;
    }
  }

  // 4. Enforce unified VALID_SCOPES across all 5 pages
  if (!src.includes("'4342P7'") || !src.includes("'CON4388'")) {
    console.error(`[FAIL] Out-of-sync VALID_SCOPES in ${file}`);
    errors++;
  }

  // 5. Enforce complete SYNC_KEYS in index.html
  if (file === 'index.html') {
    for (const key of ['con4318_sim_backup_v1', 'con4342_sim_backup_v1', 'con4388_sim_backup_v1', 'con4388_drill_best_v1']) {
      if (!src.includes(`'${key}'`)) {
        console.error(`[FAIL] Missing '${key}' in index.html SYNC_KEYS`);
        errors++;
      }
    }
  }

  // 6. Enforce subject localStorage isolation
  if (subjectCode) {
    const lsMatches = [...src.matchAll(/['"](con(\d{4})_[a-zA-Z0-9_]+)['"]/g)];
    for (const lm of lsMatches) {
      if (lm[2] !== subjectCode) {
        console.error(`[FAIL] Cross-subject storage key '${lm[1]}' found in ${file}`);
        errors++;
      }
    }
  }

  // 7. Zero stray CON4342 copy in con4388.html
  if (file === 'con4388.html') {
    src.split('\n').forEach((line, i) => {
      if (line.includes('4342') && !line.includes('VALID_SCOPES')) {
        console.error(`[FAIL] Stray '4342' reference in con4388.html:${i + 1}`);
        errors++;
      }
    });
  }

  // 8. Timer cleanup guard in con4342.html
  if (file === 'con4342.html') {
    const clearMatches = src.match(/clearInterval\(\s*log5bDrawTimer\s*\)/g) || [];
    if (clearMatches.length < 4) {
      console.error(`[FAIL] Expected >= 4 clearInterval(log5bDrawTimer) guards in con4342.html, found ${clearMatches.length}`);
      errors++;
    }
  }

  // 9. Enforce shared FSRS-6 module on all 4 subject pages (zero duplicated weight arrays)
  if (subjectCode) {
    if (!src.includes('/src/shared/fsrs6-core.js')) {
      console.error(`[FAIL] Missing /src/shared/fsrs6-core.js in ${file}`);
      errors++;
    }
    if (src.includes('0.212, 1.2931, 2.3065')) {
      console.error(`[FAIL] Duplicated FSRS-6 weights found in ${file}`);
      errors++;
    }
  }

  // 10. Enforce strict zero-unsafe-eval Content-Security-Policy meta tag
  if (!src.includes('http-equiv="Content-Security-Policy"')) {
    console.error(`[FAIL] Missing Content-Security-Policy meta tag in ${file}`);
    errors++;
  }
  if (src.includes("'unsafe-eval'")) {
    console.error(`[FAIL] Found disallowed 'unsafe-eval' in CSP of ${file}`);
    errors++;
  }

  // 11. Forbid stray ASCII control characters (< 0x20 except \t, \n, \r) that break parse5/vite-plugin-pwa
  for (let ci = 0; ci < src.length; ci++) {
    const code = src.charCodeAt(ci);
    if (code < 32 && code !== 9 && code !== 10 && code !== 13) {
      const lineNo = src.slice(0, ci).split('\n').length;
      console.error(`[FAIL] Stray ASCII control char 0x${code.toString(16)} in ${file}:${lineNo}`);
      errors++;
      break;
    }
  }

  // 12. Enforce lazy MathLive + unified calc-prefs across all 4 subject pages
  if (subjectCode) {
    for (const reqSub of ['/src/shared/lazy-mathlive.js', '/src/shared/calc-prefs.js']) {
      if (!src.includes(reqSub)) {
        console.error(`[FAIL] Missing '${reqSub}' in ${file}`);
        errors++;
      }
    }
    if (src.includes('mathlive@0.101.2/dist/mathlive.min.js') || src.includes('compute-engine@0.26.0/dist/compute-engine.min.js')) {
      console.error(`[FAIL] Eager MathLive/ComputeEngine CDN tag found in ${file} (must lazy-load via /src/shared/lazy-mathlive.js)`);
      errors++;
    }
  }

  // 13. Enforce local Vite-bundled KaTeX on all 5 pages & shared workspace CSS/JS on 4318/4342/4388
  if (!src.includes('/src/shared/katex-local.js')) {
    console.error(`[FAIL] Missing local KaTeX bundle '/src/shared/katex-local.js' in ${file}`);
    errors++;
  }
  if (src.includes('cdn.jsdelivr.net/npm/katex@')) {
    console.error(`[FAIL] External KaTeX CDN tag still present in ${file} (must use /src/shared/katex-local.js)`);
    errors++;
  }
  if (file === 'con4318.html' || file === 'con4342.html' || file === 'con4388.html') {
    for (const reqShared of ['/src/styles/exam-workspace.css', '/src/shared/workspace-core.js']) {
      if (!src.includes(reqShared)) {
        console.error(`[FAIL] Missing '${reqShared}' in ${file}`);
        errors++;
      }
    }
  }

  // 14. Enforce rel="noopener" on every target="_blank" anchor (reverse-tabnabbing defense)
  for (const am of src.matchAll(/<a\b[^>]*target="_blank"[^>]*>/gi)) {
    if (!/noopener/i.test(am[0])) {
      console.error(`[FAIL] Unsafe target="_blank" without rel="noopener" in ${file}: ${am[0].slice(0, 80)}`);
      errors++;
    }
  }

  // 15. Forbid duplicated AYZZ Dark Precision inline CSS in 4318/4342/4388 (must live in exam-workspace.css)
  if ((file === 'con4318.html' || file === 'con4342.html' || file === 'con4388.html') && src.includes('AYZZ DARK PRECISION DESIGN SYSTEM')) {
    console.error(`[FAIL] Duplicated AYZZ Dark Precision inline CSS found in ${file} (must live in /src/styles/exam-workspace.css)`);
    errors++;
  }

  // 16. Forbid duplicated CASIO_KEY_GUIDE / decodeProgCode in 4318/4342/4388 (must live in workspace-core.js)
  if (file === 'con4318.html' || file === 'con4342.html' || file === 'con4388.html') {
    if (src.includes('const CASIO_KEY_GUIDE') || src.includes('function decodeProgCode(')) {
      console.error(`[FAIL] Duplicated CASIO_KEY_GUIDE or decodeProgCode found in ${file} (must live in /src/shared/workspace-core.js)`);
      errors++;
    }
  }

  // 17. Enforce single-source-of-truth license-core.js (zero duplicated computeChecksum/verifyLicenseKey in HTML)
  if (/function\s+(?:computeChecksum|verifyLicenseKey|getUnlockedScopes|saveUnlockedScope)\s*\(/.test(src)) {
    console.error(`[FAIL] Duplicated license function found in ${file} (must use /src/shared/license-core.js)`);
    errors++;
  }

  // Check #19b. Enforce /src/shared/html5-enhance.js across all 5 HTML pages
  if (!src.includes('/src/shared/html5-enhance.js')) {
    console.error(`[FAIL] Missing '/src/shared/html5-enhance.js' in ${file}`);
    errors++;
  }

  // Check #23. Phase 13: Enforce 0 inline on*= handlers and 0 Function() in con4334.html
  if (file === 'index.html' || file === 'con4334.html' || file === 'con4342.html' || file === 'con4388.html') {
    const inlineOn = src.match(/\bon[a-z]+\s*=\s*["'][^"']*["']/gi) || [];
    if (inlineOn.length > 0) {
      console.error(`[FAIL] Check #23: ${file} has ${inlineOn.length} inline on*= handler(s)`);
      errors++;
    }
    if (/\bFunction\s*\(/.test(src)) {
      console.error(`[FAIL] Check #23: ${file} still contains dynamic Function() constructor`);
      errors++;
    }
  }

  console.log(`[OK] ${file} (${idx} inline scripts verified)`);
}

if (errors > 0) {
  console.error(`\nStatic audit FAILED with ${errors} error(s).`);
  process.exit(1);
}
console.log('\nPASS: All 23 static, security, PWA, HTML-partial, Lighthouse-config, license-sync, and storage-isolation checks passed!');
