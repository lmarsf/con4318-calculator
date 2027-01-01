/**
 * Shared Unified EngineeringPaper Workspace, Casio Guide & Question-Sensor Core
 * used across CON4318, CON4342, and CON4388.
 */
import { safeEvalMath } from './safe-math.js';

export const DEFAULT_CODE_XOR_KEY = 'CON4318-FPS-3714615-LOCK';

export const CASIO_KEY_GUIDE = Object.freeze({
  'ClrMemory': '清除全部變數：[SHIFT] → [9] (CLR) → [1] (Mcl) → [EXE]',
  'Pol(': '直角轉極座標：[Pol(] 鍵（或 [SHIFT] [+]）',
  'Rec(': '極座標轉直角：[SHIFT] [-] (Rec()',
  'Lbl ': '標籤位置：[SHIFT] [3] (PROG) → [►] → [1] (Lbl)',
  'Goto ': '跳轉標籤：[SHIFT] [3] (PROG) → [►] → [2] (Goto)',
  '→': '存入變數：[SHIFT] [RCL] (STO) → [A/B/C/D/X/Y/M]（程式編輯中為 [SHIFT] [3] → [2]）',
  '◢': '顯示結果並暫停：[SHIFT] [3] (PROG) → [5] (◢)',
  '⇒': '條件成立執行：[SHIFT] [3] (PROG) → [3] (⇒)',
  '?': '等待輸入數值：[SHIFT] [3] (PROG) → [1] (?)',
  '⁻¹': '倒數鍵：直接按 [x⁻¹]',
  '²': '平方鍵：直接按 [x²]',
  '√(': '開方鍵：直接按 [√]',
  'π': '圓周率：[SHIFT] [EXP] (π)',
  'tan⁻¹(': '反正切：[SHIFT] [tan] (tan⁻¹)',
  'sin⁻¹(': '反正弦：[SHIFT] [sin] (sin⁻¹)',
  'tan(': '正切：直接按 [tan]',
  'sin(': '正弦：直接按 [sin]',
  'cos(': '餘弦：直接按 [cos]',
  'log(': '常用對數：直接按 [log]',
  '÷': '除號：直接按 [÷]',
  '×': '乘號：直接按 [×]',
  'M+': '累加至 M：直接按 [M+]',
  'Ans': '上次答案：直接按 [Ans]',
});

let _toastTimer = null;

export function escapeHtmlLite(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function showToast(msg) {
  const el = document.getElementById('toastBox');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

export function copyTextSafe(text) {
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast('已複製至剪貼簿 ✓');
  } catch {
    showToast('複製失敗，請手動選取複製');
  }
}

export function decodeProgCode(p, xorKey = DEFAULT_CODE_XOR_KEY) {
  if (!p || !p.enc) return '';
  const binStr = atob(p.enc);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i) ^ xorKey.charCodeAt(i % xorKey.length);
  }
  return new TextDecoder('utf-8').decode(bytes);
}

export function showCasioKeyHint(tok, el) {
  const box = document.getElementById('casioKeyHintBox');
  if (!box) return;
  document.querySelectorAll('#codePre .casio-tok.tok-active').forEach((n) => n.classList.remove('tok-active'));
  if (el) el.classList.add('tok-active');
  const guide = CASIO_KEY_GUIDE[tok] || '直接於計數機按對應按鍵輸入';
  box.innerHTML = `<span class="font-mono font-black text-amber-300 mr-1.5">[${escapeHtmlLite(tok.trim())}]</span><span>${escapeHtmlLite(guide)}</span>`;
  box.classList.remove('hidden');
}

export function renderInteractiveCasioCode(codeText) {
  const tokens = Object.keys(CASIO_KEY_GUIDE).sort((a, b) => b.length - a.length);
  const esc = tokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const re = new RegExp('(' + esc.join('|') + ')', 'g');
  return escapeHtmlLite(codeText).replace(re, (m) => {
    const encoded = encodeURIComponent(m);
    return `<span class="casio-tok" onclick="showCasioKeyHint(decodeURIComponent('${encoded}'), this)" title="點擊查看 Casio 按鍵方法">${m}</span>`;
  });
}

export function formatTimerMMSS(sec) {
  const m = Math.floor(Math.max(0, sec) / 60);
  const s = Math.max(0, sec) % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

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
  window.CASIO_KEY_GUIDE = CASIO_KEY_GUIDE;
  window.escapeHtmlLite = escapeHtmlLite;
  window.showToast = showToast;
  window.copyTextSafe = copyTextSafe;
  window.decodeProgCode = decodeProgCode;
  window.showCasioKeyHint = showCasioKeyHint;
  window.renderInteractiveCasioCode = renderInteractiveCasioCode;
  window.formatTimerMMSS = formatTimerMMSS;
  window.extractQRefNumber = extractQRefNumber;
  window.getSafeHeaderTop = getSafeHeaderTop;
  window.clearLeaderOverlay = clearLeaderOverlay;
  window.evalSimpleArithUniversal = evalSimpleArithUniversal;
}
