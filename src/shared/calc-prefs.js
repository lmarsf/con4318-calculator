/**
 * Shared LCD Display Format (Norm1 / Fix2 / Fix3) & Web Audio Key Click module
 * used across CON4318, CON4342, and CON4388 Casio fx-50FH simulators.
 */

const LCD_FMT_KEY = 'examcalc_lcd_fmt';
const SOUND_KEY = 'examcalc_sound';
const MODES = ['Norm1', 'Fix2', 'Fix3'];

let lcdFormatMode = (() => {
  try {
    return localStorage.getItem(LCD_FMT_KEY) || 'Norm1';
  } catch {
    return 'Norm1';
  }
})();

let calcSoundEnabled = (() => {
  try {
    return localStorage.getItem(SOUND_KEY) === '1';
  } catch {
    return false;
  }
})();

let audioCtx = null;

export function getLcdFormatMode() {
  return lcdFormatMode;
}

export function isCalcSoundEnabled() {
  return calcSoundEnabled;
}

export function playKeyClickSound() {
  if (!calcSoundEnabled) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(920, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(280, audioCtx.currentTime + 0.028);
    gain.gain.setValueAtTime(0.06, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.03);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.032);
  } catch {}
}

export function updateLcdFormatUI() {
  const fmtBtn = document.getElementById('btnLcdFmt');
  if (fmtBtn) fmtBtn.textContent = lcdFormatMode;
  const sndBtn = document.getElementById('btnCalcSound');
  if (sndBtn) sndBtn.textContent = calcSoundEnabled ? '🔊' : '🔇';
}

export function cycleLcdFormat() {
  lcdFormatMode = MODES[(MODES.indexOf(lcdFormatMode) + 1) % MODES.length];
  try {
    localStorage.setItem(LCD_FMT_KEY, lcdFormatMode);
  } catch {}
  updateLcdFormatUI();
  if (typeof window.updateCalcUI === 'function') window.updateCalcUI();
  if (typeof window.renderHistoryChips === 'function') window.renderHistoryChips();
  if (typeof window.showToast === 'function') window.showToast('LCD 與暫存列表格式：' + lcdFormatMode);
}

export function toggleCalcSound() {
  calcSoundEnabled = !calcSoundEnabled;
  try {
    localStorage.setItem(SOUND_KEY, calcSoundEnabled ? '1' : '0');
  } catch {}
  updateLcdFormatUI();
  if (calcSoundEnabled) playKeyClickSound();
  if (typeof window.showToast === 'function') {
    window.showToast(calcSoundEnabled ? '🔊 按鍵音效已開啟' : '🔇 按鍵音效已靜音');
  }
}

export function applyLcdNumberFormat(rawStr) {
  if (lcdFormatMode === 'Norm1') return rawStr;
  const s = String(rawStr || '').trim();
  if (!/^-?\d+(\.\d+)?(e[+-]?\d+)?$/i.test(s)) return rawStr;
  if (
    typeof window.calcState !== 'undefined' &&
    window.calcState.phase !== 'DISP' &&
    window.calcState.phase !== 'END'
  ) {
    return rawStr;
  }
  const n = Number(s);
  if (!Number.isFinite(n)) return rawStr;
  return lcdFormatMode === 'Fix2' ? n.toFixed(2) : n.toFixed(3);
}

if (typeof window !== 'undefined') {
  window.IveCalcPrefs = {
    getLcdFormatMode,
    isCalcSoundEnabled,
    playKeyClickSound,
    cycleLcdFormat,
    toggleCalcSound,
    updateLcdFormatUI,
    applyLcdNumberFormat,
  };
  window.playKeyClickSound = playKeyClickSound;
  window.cycleLcdFormat = cycleLcdFormat;
  window.toggleCalcSound = toggleCalcSound;
  window.updateLcdFormatUI = updateLcdFormatUI;
  window.applyLcdNumberFormat = applyLcdNumberFormat;
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', updateLcdFormatUI, { once: true });
  } else {
    updateLcdFormatUI();
  }
}
