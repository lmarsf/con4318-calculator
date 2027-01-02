import { get as idbGet, set as idbSet, del as idbDel, keys as idbKeys } from 'idb-keyval';

/**
 * Phase 8–11: Modern HTML5 Living Standard, CSP Event Delegation & CalcpadCE/EngineeringPaper UX
 * - Zero-inline CSP Event Delegation for Casio keypad & LCD controls (108 inline handlers removed)
 * - CalcpadCE-inspired Civil SI Unit Converter Popover (with 1-click Send-to-LCD)
 * - EngineeringPaper.xyz-inspired Full Calculation Sheet URL-Hash Share & Restore (#ive=...)
 * - IndexedDB offline mirror via idb-keyval, Mobile Bottom Thumb Bar, Handedness Swap, Font Scale, Keyboard Calc
 */

export const iveHtml5Caps = {
  viewTransitions: typeof document !== 'undefined' && typeof document.startViewTransition === 'function',
  popover: typeof HTMLElement !== 'undefined' && typeof HTMLElement.prototype.showPopover === 'function',
  dialog: typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal === 'function',
  webShare: typeof navigator !== 'undefined' && typeof navigator.share === 'function',
  indexedDB: typeof indexedDB !== 'undefined',
  compressionStream: typeof CompressionStream === 'function' && typeof DecompressionStream === 'function',
  vibrate: typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function',
};

export const iveIdbMirror = {
  async save(key, value) {
    if (!iveHtml5Caps.indexedDB) return false;
    try { await idbSet(String(key), value); return true; } catch { return false; }
  },
  async load(key) {
    if (!iveHtml5Caps.indexedDB) return null;
    try { const val = await idbGet(String(key)); return val === undefined ? null : val; } catch { return null; }
  },
  async remove(key) {
    if (!iveHtml5Caps.indexedDB) return false;
    try { await idbDel(String(key)); return true; } catch { return false; }
  },
  async listKeys() {
    if (!iveHtml5Caps.indexedDB) return [];
    try { return await idbKeys(); } catch { return []; }
  },
};

function toBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str) {
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export async function encodeHashState(payload) {
  const json = JSON.stringify(payload);
  const rawBytes = new TextEncoder().encode(json);
  if (iveHtml5Caps.compressionStream) {
    try {
      const cs = new CompressionStream('gzip');
      const writer = cs.writable.getWriter();
      writer.write(rawBytes);
      writer.close();
      const buf = await new Response(cs.readable).arrayBuffer();
      return 'gz.' + toBase64Url(new Uint8Array(buf));
    } catch {}
  }
  return 'raw.' + toBase64Url(rawBytes);
}

export async function decodeHashState(token) {
  if (!token || typeof token !== 'string') return null;
  const clean = token.replace(/^#/, '').replace(/^ive=/, '').trim();
  if (clean.startsWith('gz.') && iveHtml5Caps.compressionStream) {
    const bytes = fromBase64Url(clean.slice(3));
    const ds = new DecompressionStream('gzip');
    const writer = ds.writable.getWriter();
    writer.write(bytes);
    writer.close();
    const text = await new Response(ds.readable).text();
    return JSON.parse(text);
  }
  if (clean.startsWith('raw.')) {
    const bytes = fromBase64Url(clean.slice(4));
    return JSON.parse(new TextDecoder().decode(bytes));
  }
  return null;
}

export async function shareCalcResult({ title = document.title, text = '', url = window.location.href } = {}) {
  if (iveHtml5Caps.webShare) {
    try {
      await navigator.share({ title, text, url });
      return 'shared';
    } catch (err) {
      if (err && err.name === 'AbortError') return 'cancelled';
    }
  }
  const fallback = [title, text, url].filter(Boolean).join('\n');
  if (typeof window.copyTextSafe === 'function') {
    await window.copyTextSafe(fallback);
  } else if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    await navigator.clipboard.writeText(fallback);
  }
  if (typeof window.showToast === 'function') {
    window.showToast('已複製計算書分享連結到剪貼簿');
  }
  return 'copied';
}

function escapeText(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function showSharedSnapshotPopover(data) {
  if (!data || typeof document === 'undefined') return null;
  let pop = document.getElementById('iveSharedPopover');
  if (!pop) {
    pop = document.createElement('div');
    pop.id = 'iveSharedPopover';
    pop.setAttribute('popover', 'auto');
    pop.setAttribute('role', 'dialog');
    pop.setAttribute('aria-label', '已載入分享的計算書快照');
    pop.className = 'fixed top-16 left-1/2 -translate-x-1/2 z-50 max-w-md w-[92vw] rounded-2xl bg-slate-900/95 text-slate-100 border border-emerald-400/50 shadow-2xl p-4 backdrop-blur';
    document.body.appendChild(pop);
  }
  const subj = escapeText(data.subj || data.subject || 'IVE Civil');
  const lcd = escapeText(data.lcd ?? '—');
  const ansEntries = data.answers && typeof data.answers === 'object' ? Object.entries(data.answers) : [];
  const hist = Array.isArray(data.history) && data.history.length
    ? data.history.slice(0, 6).map((x) => `<span class="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[11px]">${escapeText(x)}</span>`).join(' ')
    : '<span class="text-slate-400 text-[11px]">無額外暫存數值</span>';

  const restoreBtnHtml = ansEntries.length
    ? `<button id="btnRestoreSharedSheet" type="button" class="mt-2.5 w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition">📥 還原這份計算書（${ansEntries.length} 個作答格）</button>`
    : '';

  pop.innerHTML = `
    <div class="flex items-start justify-between gap-2 mb-2">
      <div>
        <div class="text-xs font-extrabold text-emerald-300">已開啟分享計算書快照（HTML5 Popover）</div>
        <div class="text-[11px] text-slate-400">${subj} · 點擊外部或按 Esc 關閉</div>
      </div>
      <button type="button" popovertarget="iveSharedPopover" popovertargetaction="hide" class="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-600">✕</button>
    </div>
    <div class="rounded-xl bg-slate-950/90 border border-slate-700 px-3 py-2 mb-2 flex items-center justify-between">
      <span class="text-[11px] text-slate-400">LCD 數值</span>
      <span class="font-mono font-extrabold text-base text-emerald-300">${lcd}</span>
    </div>
    <div class="flex flex-wrap gap-1.5">${hist}</div>
    ${restoreBtnHtml}
  `;

  const restoreBtn = pop.querySelector('#btnRestoreSharedSheet');
  if (restoreBtn) {
    restoreBtn.addEventListener('click', () => {
      let restored = 0;
      for (const [id, val] of ansEntries) {
        const el = document.getElementById(id);
        if (el && (el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA')) {
          el.value = String(val);
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
          restored++;
        }
      }
      if (typeof window.showToast === 'function') {
        window.showToast(`已還原 ${restored} 個計算書作答欄`);
      }
      if (typeof pop.hidePopover === 'function') {
        try { pop.hidePopover(); } catch {}
      }
    });
  }

  if (iveHtml5Caps.popover && typeof pop.showPopover === 'function') {
    try { pop.showPopover(); } catch { pop.classList.remove('hidden'); }
  } else {
    pop.classList.remove('hidden');
  }
  return pop;
}

/* Phase 11: CalcpadCE-inspired Civil Engineering SI Unit Converter (Native Popover) */
const CIVIL_UNITS = {
  force: { label: '力 Force', units: { kN: 1000, N: 1, MN: 1e6, tf: 9806.65 } },
  stress: { label: '應力 / 壓力 Stress', units: { 'MPa (N/mm²)': 1e6, kPa: 1e3, Pa: 1, GPa: 1e9 } },
  moment: { label: '彎矩 Moment', units: { kNm: 1000, Nm: 1, Nmm: 0.001, MNm: 1e6 } },
  inertia: { label: '慣性矩 Inertia I', units: { 'cm⁴': 1e-8, 'mm⁴': 1e-12, 'm⁴': 1 } },
  speed: { label: '速度 Speed', units: { 'km/h': 1 / 3.6, 'm/s': 1 } },
  density: { label: '容重 / 密度', units: { 'kN/m³': 1000 / 9.80665, 'kg/m³': 1 } },
  angle: { label: '角度 Angle', units: { 'deg (°)': Math.PI / 180, rad: 1 } },
};

function initCivilUnitPopover() {
  if (typeof document === 'undefined' || !document.getElementById('btnUnitConverter')) return;
  if (document.getElementById('iveUnitPopover')) return;

  const pop = document.createElement('div');
  pop.id = 'iveUnitPopover';
  pop.setAttribute('popover', 'auto');
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-label', '土木工程 SI 單位換算器');
  pop.className = 'fixed top-16 left-1/2 -translate-x-1/2 z-50 max-w-sm w-[92vw] rounded-2xl bg-slate-900/95 text-slate-100 border border-indigo-400/50 shadow-2xl p-4 backdrop-blur';

  const catOptions = Object.entries(CIVIL_UNITS)
    .map(([k, v]) => `<option value="${k}">${v.label}</option>`)
    .join('');

  pop.innerHTML = `
    <div class="flex items-center justify-between gap-2 mb-2.5">
      <div class="text-xs font-extrabold text-indigo-300">📐 土木工程 SI 單位追蹤換算（Calcpad 模式）</div>
      <button type="button" popovertarget="iveUnitPopover" popovertargetaction="hide" class="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-600">✕</button>
    </div>
    <div class="space-y-2 text-xs">
      <select id="iveUnitCat" class="w-full bg-slate-800 text-slate-100 border border-slate-600 rounded-lg px-2 py-1.5 font-bold">${catOptions}</select>
      <div class="grid grid-cols-2 gap-2">
        <input id="iveUnitVal" type="number" step="any" value="10" class="bg-slate-950 text-emerald-300 font-mono font-bold border border-slate-600 rounded-lg px-2 py-1.5" placeholder="數值">
        <select id="iveUnitFrom" class="bg-slate-800 text-slate-100 border border-slate-600 rounded-lg px-2 py-1.5 font-mono"></select>
      </div>
      <div class="grid grid-cols-2 gap-2 items-center">
        <div id="iveUnitOut" class="bg-slate-950/90 text-sky-300 font-mono font-extrabold text-sm border border-indigo-500/40 rounded-lg px-2.5 py-1.5 truncate">10000</div>
        <select id="iveUnitTo" class="bg-slate-800 text-slate-100 border border-slate-600 rounded-lg px-2 py-1.5 font-mono"></select>
      </div>
      <button id="iveUnitSendLcd" type="button" class="w-full py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition">➔ 送入 Casio LCD</button>
    </div>
  `;
  document.body.appendChild(pop);

  const catEl = pop.querySelector('#iveUnitCat');
  const valEl = pop.querySelector('#iveUnitVal');
  const fromEl = pop.querySelector('#iveUnitFrom');
  const toEl = pop.querySelector('#iveUnitTo');
  const outEl = pop.querySelector('#iveUnitOut');

  const compute = () => {
    const cat = CIVIL_UNITS[catEl.value] || CIVIL_UNITS.force;
    const v = parseFloat(valEl.value);
    const f1 = cat.units[fromEl.value];
    const f2 = cat.units[toEl.value];
    if (!Number.isFinite(v) || !f1 || !f2) {
      outEl.textContent = '—';
      return null;
    }
    const res = (v * f1) / f2;
    const fmt = Math.abs(res) >= 1e7 || (res !== 0 && Math.abs(res) < 1e-4)
      ? res.toExponential(4)
      : String(Number(res.toPrecision(8)));
    outEl.textContent = fmt;
    return fmt;
  };

  const populateUnits = () => {
    const cat = CIVIL_UNITS[catEl.value] || CIVIL_UNITS.force;
    const keys = Object.keys(cat.units);
    fromEl.innerHTML = keys.map((k) => `<option value="${k}">${k}</option>`).join('');
    toEl.innerHTML = keys.map((k, i) => `<option value="${k}" ${i === 1 ? 'selected' : ''}>${k}</option>`).join('');
    compute();
  };

  catEl.addEventListener('change', populateUnits);
  valEl.addEventListener('input', compute);
  fromEl.addEventListener('change', compute);
  toEl.addEventListener('change', compute);
  pop.querySelector('#iveUnitSendLcd')?.addEventListener('click', () => {
    const numStr = compute();
    if (!numStr || typeof window.pressKey !== 'function') return;
    if (typeof window.pressAC === 'function') window.pressAC();
    for (const ch of numStr) {
      if (ch === '-') window.pressKey('(-)');
      else if (/[0-9.]/.test(ch)) window.pressKey(ch);
    }
    if (typeof window.showToast === 'function') window.showToast(`已送入換算結果：${numStr}`);
    if (typeof pop.hidePopover === 'function') { try { pop.hidePopover(); } catch {} }
  });

  populateUnits();
}

/* Phase 11: CSP-Ready Zero-Inline Event Delegation for Casio Keypad & LCD Strip */
function initCalcDelegation() {
  if (typeof document === 'undefined' || document.documentElement.dataset.calcDelegated) return;
  document.documentElement.dataset.calcDelegated = '1';

  document.addEventListener('click', (e) => {
    const btn = e.target && e.target.closest ? e.target.closest('[data-calc-key],[data-calc-fn],[data-calc-act]') : null;
    if (!btn) return;
    if (btn.hasAttribute('data-calc-key')) {
      if (typeof window.pressKey === 'function') window.pressKey(btn.getAttribute('data-calc-key'));
      return;
    }
    if (btn.hasAttribute('data-calc-fn')) {
      if (typeof window.pressFn === 'function') window.pressFn(btn.getAttribute('data-calc-fn'));
      return;
    }
    const act = btn.getAttribute('data-calc-act');
    if (act === 'shift' && typeof window.toggleShift === 'function') window.toggleShift();
    else if (act === 'del') {
      if (typeof window.pressDel === 'function') window.pressDel();
      else if (typeof window.pressDEL === 'function') window.pressDEL();
    } else if (act === 'ac' && typeof window.pressAC === 'function') window.pressAC();
    else if (act === 'exe' && typeof window.pressEXE === 'function') window.pressEXE();
    else if (act === 'fmt' && typeof window.cycleLcdFormat === 'function') window.cycleLcdFormat();
    else if (act === 'sound' && typeof window.toggleCalcSound === 'function') window.toggleCalcSound();
    else if (act === 'undo' && typeof window.undoCalcStep === 'function') window.undoCalcStep();
    else if (act === 'fill' && typeof window.insertCurrentLCD === 'function') window.insertCurrentLCD();
  });

  document.addEventListener('change', (e) => {
    const sel = e.target && e.target.closest ? e.target.closest('[data-calc-change]') : null;
    if (!sel) return;
    if (sel.getAttribute('data-calc-change') === 'history' && typeof window.renderHistoryChips === 'function') {
      window.renderHistoryChips();
    }
  });

  const dragEl = document.querySelector('[data-calc-drag="LCD"]');
  if (dragEl) {
    dragEl.addEventListener('dragstart', (ev) => {
      if (typeof window.onLCDDragStart === 'function') window.onLCDDragStart(ev);
    });
    dragEl.addEventListener('touchstart', (ev) => {
      if (typeof window.onTouchDragStart === 'function') window.onTouchDragStart(ev, 'LCD');
    }, { passive: true });
  }
}

function getMainWorkspaceEl() {
  return document.getElementById('mainGrid') || document.getElementById('mainWorkspace') || document.querySelector('main');
}

function initScenarioUx() {
  const mainEl = getMainWorkspaceEl();
  const asideEl = mainEl ? mainEl.querySelector(':scope > aside') : null;
  const sectionEl = mainEl ? mainEl.querySelector(':scope > section') : null;

  const applyCalcSide = (side) => {
    if (!mainEl) return;
    const normalized = side === 'right' ? 'right' : 'left';
    mainEl.setAttribute('data-calc-side', normalized);
    try { localStorage.setItem('ive_ux_calc_side', normalized); } catch {}
    const btn = document.getElementById('btnSwapHand');
    if (btn) btn.textContent = normalized === 'right' ? '⇄ 機移左' : '⇄ 機移右';
  };

  let savedSide = 'left';
  try { savedSide = localStorage.getItem('ive_ux_calc_side') || 'left'; } catch {}
  applyCalcSide(savedSide);

  const swapBtn = document.getElementById('btnSwapHand');
  if (swapBtn && !swapBtn.dataset.uxBound) {
    swapBtn.dataset.uxBound = '1';
    swapBtn.addEventListener('click', () => {
      const next = (mainEl && mainEl.getAttribute('data-calc-side') === 'right') ? 'left' : 'right';
      applyCalcSide(next);
      if (typeof window.showToast === 'function') {
        window.showToast(next === 'right' ? '已切換為右手計數機佈局' : '已切換為左手計數機佈局');
      }
    });
  }

  const scaleOrder = ['md', 'lg', 'sm'];
  const scaleLabel = { md: 'A 標準', lg: 'A+ 大字', sm: 'A- 緊湊' };
  const applyFontScale = (scale) => {
    if (!mainEl) return;
    const s = scaleOrder.includes(scale) ? scale : 'md';
    mainEl.setAttribute('data-paper-scale', s);
    try { localStorage.setItem('ive_ux_font_scale', s); } catch {}
    const btn = document.getElementById('btnCycleFontScale');
    if (btn) btn.textContent = scaleLabel[s];
    const mobBtn = document.getElementById('btnMobFontScale');
    if (mobBtn) mobBtn.textContent = s === 'lg' ? 'A+' : s === 'sm' ? 'A-' : 'A';
  };

  let savedScale = 'md';
  try { savedScale = localStorage.getItem('ive_ux_font_scale') || 'md'; } catch {}
  applyFontScale(savedScale);

  const cycleScale = () => {
    const cur = (mainEl && mainEl.getAttribute('data-paper-scale')) || 'md';
    const next = scaleOrder[(scaleOrder.indexOf(cur) + 1) % scaleOrder.length];
    applyFontScale(next);
    if (typeof window.showToast === 'function') {
      window.showToast(`試卷字體已切換：${scaleLabel[next]}`);
    }
  };

  const fontBtn = document.getElementById('btnCycleFontScale');
  if (fontBtn && !fontBtn.dataset.uxBound) {
    fontBtn.dataset.uxBound = '1';
    fontBtn.addEventListener('click', cycleScale);
  }

  const updateNetStatus = () => {
    const pill = document.getElementById('iveNetStatusPill');
    if (!pill) return;
    if (navigator.onLine) {
      pill.textContent = '● 離線就緒';
      pill.className = 'px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30';
    } else {
      pill.textContent = '● 離線模式';
      pill.className = 'px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-200 border border-amber-400/40';
    }
  };
  updateNetStatus();
  window.addEventListener('online', updateNetStatus);
  window.addEventListener('offline', updateNetStatus);

  document.addEventListener('pointerdown', (e) => {
    if (!iveHtml5Caps.vibrate) return;
    const t = e.target;
    if (t && t.closest && t.closest('.key-btn')) {
      try { navigator.vibrate(8); } catch {}
    }
  }, { passive: true });

  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const active = document.activeElement;
    if (active && (
      /^(INPUT|TEXTAREA|SELECT|MATH-FIELD)$/.test(active.tagName) ||
      active.isContentEditable
    )) {
      return;
    }
    if (typeof window.pressKey !== 'function') return;
    if (/^[0-9.()+\-]$/.test(e.key)) {
      e.preventDefault();
      window.pressKey(e.key);
    } else if (e.key === '*') {
      e.preventDefault();
      window.pressKey('×');
    } else if (e.key === '/') {
      e.preventDefault();
      window.pressKey('÷');
    } else if (e.key === 'Enter' && typeof window.pressEXE === 'function') {
      e.preventDefault();
      window.pressEXE();
    } else if (e.key === 'Backspace') {
      if (typeof window.pressDel === 'function') { e.preventDefault(); window.pressDel(); }
      else if (typeof window.pressDEL === 'function') { e.preventDefault(); window.pressDEL(); }
    } else if (e.key === 'Delete' && typeof window.pressAC === 'function') {
      e.preventDefault();
      window.pressAC();
    }
  });

  const lcdEl = document.getElementById('lcdBottom');
  if (asideEl && sectionEl && lcdEl && !document.getElementById('iveMobileThumbBar')) {
    const bar = document.createElement('nav');
    bar.id = 'iveMobileThumbBar';
    bar.setAttribute('aria-label', '手機單手快捷導覽');
    bar.className = 'md:hidden fixed bottom-0 inset-x-0 z-40 bg-slate-950/95 backdrop-blur border-t border-slate-700/80 px-3 pt-2 flex items-center justify-between gap-2 shadow-2xl';
    bar.innerHTML = `
      <div class="flex items-center gap-1.5 min-w-0 flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1">
        <span class="text-[10px] font-bold text-emerald-400 shrink-0">LCD</span>
        <span id="iveThumbLcd" class="font-mono text-xs font-extrabold text-slate-100 truncate">0</span>
      </div>
      <button id="btnMobJumpCalc" type="button" class="shrink-0 px-2.5 py-1.5 rounded-lg bg-sky-600 active:bg-sky-500 text-white text-[11px] font-bold">🧮 計數機</button>
      <button id="btnMobJumpQ" type="button" class="shrink-0 px-2.5 py-1.5 rounded-lg bg-emerald-600 active:bg-emerald-500 text-white text-[11px] font-bold">🎯 回亮題</button>
      <button id="btnMobFontScale" type="button" title="切換試卷字體大小" class="shrink-0 px-2 py-1.5 rounded-lg bg-slate-800 border border-slate-600 text-slate-100 text-[11px] font-bold">A</button>
    `;
    document.body.appendChild(bar);
    document.body.classList.add('has-mobile-thumb-bar');

    const thumbLcd = document.getElementById('iveThumbLcd');
    const syncLcd = () => {
      if (thumbLcd && lcdEl) thumbLcd.textContent = (lcdEl.textContent || '0').trim();
    };
    syncLcd();
    const obs = new MutationObserver(syncLcd);
    obs.observe(lcdEl, { childList: true, characterData: true, subtree: true });

    document.getElementById('btnMobJumpCalc')?.addEventListener('click', () => {
      asideEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    document.getElementById('btnMobJumpQ')?.addEventListener('click', () => {
      const activeRef = document.querySelector('.q-ref.q-calc-sensor') || sectionEl;
      activeRef.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    document.getElementById('btnMobFontScale')?.addEventListener('click', cycleScale);
    applyFontScale(savedScale);
  }
}

function initPhase9Html5Enhancements() {
  if (typeof document === 'undefined') return;

  initCalcDelegation();
  initCivilUnitPopover();

  const modalIds = ['fpsUnlockModal', 'mistakeModal', 'mnemonicDrillModal'];
  for (const id of modalIds) {
    const el = document.getElementById(id);
    if (el) {
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
    }
  }

  const keyHint = document.getElementById('casioKeyHintBox');
  if (keyHint) {
    keyHint.setAttribute('role', 'status');
    keyHint.setAttribute('aria-live', 'polite');
  }

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    for (const id of modalIds) {
      const el = document.getElementById(id);
      if (el && !el.classList.contains('hidden')) {
        el.classList.add('hidden');
        break;
      }
    }
  });

  // Full Calculation Sheet Share (LCD + Disp history + filled answer inputs)
  const shareBtn = document.getElementById('btnShareCalcState');
  if (shareBtn && !shareBtn.dataset.html5Bound) {
    shareBtn.dataset.html5Bound = '1';
    shareBtn.addEventListener('click', async () => {
      const lcdEl = document.getElementById('lcdBottom');
      const lcdVal = lcdEl ? (lcdEl.textContent || '0').trim() : '0';
      const chips = [...document.querySelectorAll('#dispHistoryBar button, #dispHistoryBar [draggable="true"]')]
        .map((n) => (n.textContent || '').trim())
        .filter(Boolean)
        .slice(0, 6);
      const answers = {};
      const mainEl = getMainWorkspaceEl();
      if (mainEl) {
        for (const inp of mainEl.querySelectorAll('section input[id], section select[id]')) {
          const v = (inp.value || '').trim();
          if (v && inp.type !== 'password' && inp.type !== 'checkbox') {
            answers[inp.id] = v;
          }
        }
      }
      const subjMatch = window.location.pathname.match(/con\d{4}/i);
      const payload = {
        subj: subjMatch ? subjMatch[0].toUpperCase() : 'IVE-CIVIL',
        lcd: lcdVal,
        history: chips,
        answers,
        ts: Date.now(),
      };
      const token = await encodeHashState(payload);
      await iveIdbMirror.save(`last_share_${payload.subj}`, payload);
      const shareUrl = `${window.location.origin}${window.location.pathname}#ive=${token}`;
      await shareCalcResult({
        title: `${payload.subj} 計算書分享（LCD = ${lcdVal}）`,
        text: `${payload.subj} 計算快照與 ${Object.keys(answers).length} 個作答欄`,
        url: shareUrl,
      });
    });
  }

  const checkSharedHash = () => {
    if (window.location.hash && window.location.hash.startsWith('#ive=')) {
      decodeHashState(window.location.hash)
        .then((data) => {
          if (data) {
            iveIdbMirror.save('last_received_share', data);
            showSharedSnapshotPopover(data);
          }
        })
        .catch(() => {});
    }
  };
  checkSharedHash();
  window.addEventListener('hashchange', checkSharedHash);

  initScenarioUx();
}

if (typeof window !== 'undefined') {
  window.iveHtml5Caps = iveHtml5Caps;
  window.iveIdbMirror = iveIdbMirror;
  window.encodeHashState = encodeHashState;
  window.decodeHashState = decodeHashState;
  window.shareCalcResult = shareCalcResult;
  window.showSharedSnapshotPopover = showSharedSnapshotPopover;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initPhase9Html5Enhancements);
  } else {
    initPhase9Html5Enhancements();
  }
}
