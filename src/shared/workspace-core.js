/**
 * Shared Unified EngineeringPaper Workspace & Question-Sensor utilities
 * used across CON4318, CON4342, and CON4388.
 */
import { safeEvalMath } from './safe-math.js';

export function extractQRefNumber(el) {
  if (!el) return null;
  const dv = el.getAttribute && el.getAttribute('data-val');
  if (dv !== null && dv !== '' && Number.isFinite(Number(dv))) return Number(dv);
  const txt = (el.textContent || '').replace(/,/g, '').replace(/−/g, '-');
  const eqIdx = txt.lastIndexOf('=');
  const seg = eqIdx >= 0 ? txt.slice(eqIdx + 1) : txt;
  const m = seg.match(/-?\d+(?:\.\d+)?/);
  return m ? Number(m[0]) : null;
}

export function getSafeHeaderTop() {
  const hdr = document.querySelector('header');
  if (!hdr) return 64;
  const r = hdr.getBoundingClientRect();
  return r.height > 0 && r.bottom > 0 ? Math.ceil(r.bottom) + 6 : 64;
}

export function clearLeaderOverlay() {
  const grp = document.getElementById('qRefLeaderGroup');
  if (grp) grp.innerHTML = '';
  const pill = document.getElementById('qRefStickyPill');
  if (pill) pill.classList.add('hidden');
}

export function evalSimpleArithUniversal(raw) {
  const src = String(raw || '').trim().replace(/,/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
  if (!src || !/[+\-*/^()]/.test(src) || !/^[0-9eE.+\-*/^()\s]+$/.test(src)) return NaN;
  try {
    const val = safeEvalMath(src);
    return Number.isFinite(val) ? val : NaN;
  } catch {
    return NaN;
  }
}

if (typeof window !== 'undefined') {
  window.extractQRefNumber = extractQRefNumber;
  window.getSafeHeaderTop = getSafeHeaderTop;
  window.clearLeaderOverlay = clearLeaderOverlay;
  window.evalSimpleArithUniversal = evalSimpleArithUniversal;
}
