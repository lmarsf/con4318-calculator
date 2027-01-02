import { get as idbGet, set as idbSet, del as idbDel, keys as idbKeys } from 'idb-keyval';

/**
 * Phase 8–10: Modern HTML5 Living Standard & Real-World Scenario UX Enhancements
 * - IndexedDB offline mirror via idb-keyval (breaks localStorage 5 MB limit)
 * - Native Web Share API + gzip CompressionStream URL-hash (#ive=...) + Popover API restore
 * - Modal ARIA dialog semantics + Escape dismissal
 * - Scenario 1 (MTR Commute): Mobile Bottom Thumb Bar with live LCD mirror & 1-tap Calc/Question jump
 * - Scenario 2 (iPad/Desktop Study): Left/Right handedness swap + Keyboard-First Casio control + Haptic tap
 * - Scenario 3 (Late-Night / Eye Comfort): 3-level Exam Paper font scale (sm / md / lg)
 * - Scenario 4 (Offline Confidence): Live online/offline readiness badge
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
    try {
      await idbSet(String(key), value);
      return true;
    } catch {
      return false;
    }
  },
  async load(key) {
    if (!iveHtml5Caps.indexedDB) return null;
    try {
      const val = await idbGet(String(key));
      return val === undefined ? null : val;
    } catch {
      return null;
    }
  },
  async remove(key) {
    if (!iveHtml5Caps.indexedDB) return false;
    try {
      await idbDel(String(key));
      return true;
    } catch {
      return false;
    }
  },
  async listKeys() {
    if (!iveHtml5Caps.indexedDB) return [];
    try {
      return await idbKeys();
    } catch {
      return [];
    }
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
    } catch {
      // fall through to uncompressed base64url
    }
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
    window.showToast('已複製計算分享連結到剪貼簿');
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
    pop.setAttribute('aria-label', '已載入分享的計算快照');
    pop.className = 'fixed top-16 left-1/2 -translate-x-1/2 z-50 max-w-md w-[92vw] rounded-2xl bg-slate-900/95 text-slate-100 border border-emerald-400/50 shadow-2xl p-4 backdrop-blur';
    document.body.appendChild(pop);
  }
  const subj = escapeText(data.subj || data.subject || 'IVE Civil');
  const lcd = escapeText(data.lcd ?? '—');
  const hist = Array.isArray(data.history) && data.history.length
    ? data.history.slice(0, 6).map((x) => `<span class="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[11px]">${escapeText(x)}</span>`).join(' ')
    : '<span class="text-slate-400 text-[11px]">無額外暫存數值</span>';

  pop.innerHTML = `
    <div class="flex items-start justify-between gap-2 mb-2">
      <div>
        <div class="text-xs font-extrabold text-emerald-300">已開啟分享計算快照（HTML5 Popover）</div>
        <div class="text-[11px] text-slate-400">${subj} · 點擊外部或按 Esc 關閉</div>
      </div>
      <button type="button" popovertarget="iveSharedPopover" popovertargetaction="hide" class="px-2 py-0.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 border border-slate-600">✕</button>
    </div>
    <div class="rounded-xl bg-slate-950/90 border border-slate-700 px-3 py-2 mb-2 flex items-center justify-between">
      <span class="text-[11px] text-slate-400">LCD 數值</span>
      <span class="font-mono font-extrabold text-base text-emerald-300">${lcd}</span>
    </div>
    <div class="flex flex-wrap gap-1.5">${hist}</div>
  `;

  if (iveHtml5Caps.popover && typeof pop.showPopover === 'function') {
    try {
      pop.showPopover();
    } catch {
      pop.classList.remove('hidden');
    }
  } else {
    pop.classList.remove('hidden');
  }
  return pop;
}

function getMainWorkspaceEl() {
  return document.getElementById('mainGrid') || document.getElementById('mainWorkspace') || document.querySelector('main');
}

function initScenarioUx() {
  const mainEl = getMainWorkspaceEl();
  const asideEl = mainEl ? mainEl.querySelector(':scope > aside') : null;
  const sectionEl = mainEl ? mainEl.querySelector(':scope > section') : null;

  // Scenario 2: Left/Right Handedness Swap (iPad / Desktop)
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

  // Scenario 3: 3-level Exam Paper Font Scale (md -> lg -> sm)
  const scaleOrder = ['md', 'lg', 'sm'];
  const scaleLabel = { md: 'A 標準', lg: 'A+ 大字', sm: 'A- 緊湊' };
  const applyFontScale = (scale) => {
    if (!mainEl) return;
    const s = scaleOrder.includes(scale) ? scale : 'md';
    mainEl.setAttribute('data-paper-scale', s);
    try { localStorage.setItem('ive_ux_font_scale', s); } catch {}
    const lbl = scaleLabel[s];
    const btn = document.getElementById('btnCycleFontScale');
    if (btn) btn.textContent = lbl;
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

  // Scenario 4: Live Online / Offline Readiness Pill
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

  // Scenario 2b: Keyboard-First Casio Control + Mobile Haptic Tap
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
    if (/^[0-9.()+\-*/]$/.test(e.key)) {
      e.preventDefault();
      window.pressKey(e.key);
    } else if (e.key === 'Enter' && typeof window.pressEXE === 'function') {
      e.preventDefault();
      window.pressEXE();
    } else if (e.key === 'Backspace') {
      if (typeof window.pressDEL === 'function') { e.preventDefault(); window.pressDEL(); }
      else if (typeof window.pressDel === 'function') { e.preventDefault(); window.pressDel(); }
    } else if (e.key === 'Delete' && typeof window.pressAC === 'function') {
      e.preventDefault();
      window.pressAC();
    }
  });

  // Scenario 1: Mobile Commute Bottom Thumb Bar (md:hidden)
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

  // 1. Upgrade overlay modals with native ARIA dialog semantics + Escape key dismissal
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

  // 2. Bind zero-inline #btnShareCalcState button (Web Share + gzip URL-hash)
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
      const subjMatch = window.location.pathname.match(/con\d{4}/i);
      const payload = {
        subj: subjMatch ? subjMatch[0].toUpperCase() : 'IVE-CIVIL',
        lcd: lcdVal,
        history: chips,
        ts: Date.now(),
      };
      const token = await encodeHashState(payload);
      await iveIdbMirror.save(`last_share_${payload.subj}`, payload);
      const shareUrl = `${window.location.origin}${window.location.pathname}#ive=${token}`;
      await shareCalcResult({
        title: `${payload.subj} 計算結果：${lcdVal}`,
        text: `${payload.subj} Casio 模擬器快照（LCD = ${lcdVal}）`,
        url: shareUrl,
      });
    });
  }

  // 3. Auto-decode #ive=... shared calculation snapshot on load AND same-document hashchange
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

  // 4. Phase 10 Real-World Scenario UX Enhancements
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
