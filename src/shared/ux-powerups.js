/**
 * IVE Civil Portal — Phase 32: Zero-Dependency UX Power-Ups
 * 1. Casio Mechanical Micro-Click (Web Audio API, works on iOS Safari & Android; default OFF) + Android navigator.vibrate(10)
 *    (Intentionally avoids the patched iOS 26.5+ <input type="checkbox" switch> haptic hack.)
 * 2. Screen Wake Lock API during active Exam Paper Mode timer so iPhone/iPad never auto-locks mid-exam.
 * 3. Global Cmd/Ctrl+K Native <dialog> Command Palette for instant jump across subjects, modes, fullscreen calc & P2P pairing.
 * Zero inline on*= handlers, zero eval/Function(), strict SHA-256 CSP compatible.
 */
(function initIveUxPowerups() {
  if (typeof document === 'undefined' || window.__iveUxPowerupsInit) return;
  window.__iveUxPowerupsInit = true;

  const SOUND_KEY = 'ive_casio_sound_on_v1';
  const TOUR_DONE_KEY = 'ive_tour_done_v1';
  const STYLE_ID = 'iveUxPowerupsStyle';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .ive-pu-btn {
        display: inline-flex;
        align-items: center;
        gap: 3px;
        padding: 3px 7px;
        border-radius: 6px;
        border: 1px solid rgba(148, 163, 184, 0.42);
        background: rgba(30, 41, 59, 0.9);
        color: #cbd5e1;
        font-size: 10.5px;
        font-weight: 700;
        line-height: 1.25;
        cursor: pointer;
        white-space: nowrap;
        touch-action: manipulation;
      }
      .ive-pu-btn.is-on {
        background: rgba(14, 165, 233, 0.88);
        border-color: #7dd3fc;
        color: #ffffff;
      }
      .ive-wake-badge {
        display: none;
        font-size: 10.5px;
        font-weight: 800;
        padding: 2px 7px;
        border-radius: 999px;
        background: rgba(251, 191, 36, 0.18);
        border: 1px solid rgba(251, 191, 36, 0.55);
        color: #fde68a;
        white-space: nowrap;
      }
      .ive-wake-badge.show { display: inline-flex; align-items: center; gap: 3px; }

      /* Native <dialog> Command Palette (Ctrl+K / Cmd+K) */
      #iveCmdDialog {
        padding: 0;
        border: 1.5px solid #334155;
        border-radius: 14px;
        background: #0f172a;
        color: #f8fafc;
        max-width: min(500px, calc(100vw - 24px));
        width: 100%;
        box-shadow: 0 24px 60px rgba(0, 0, 0, 0.6);
        font-family: 'Noto Sans TC', system-ui, -apple-system, sans-serif;
        overflow: hidden;
      }
      #iveCmdDialog::backdrop {
        background: rgba(2, 6, 23, 0.68);
        backdrop-filter: blur(4px);
      }
      .ive-cmd-head {
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 12px 14px;
        border-bottom: 1px solid #1e293b;
      }
      .ive-cmd-input {
        flex: 1;
        border: none;
        background: transparent;
        color: #f8fafc;
        font-size: 15px;
        outline: none;
      }
      .ive-cmd-kbd {
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 10.5px;
        padding: 2px 6px;
        border-radius: 5px;
        background: #1e293b;
        color: #94a3b8;
        border: 1px solid #334155;
      }
      .ive-cmd-list {
        max-height: 320px;
        overflow-y: auto;
        padding: 6px;
      }
      .ive-cmd-item {
        width: 100%;
        text-align: left;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 9px 11px;
        border: none;
        border-radius: 8px;
        background: transparent;
        color: #e2e8f0;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
      }
      .ive-cmd-item:hover, .ive-cmd-item.active {
        background: #1e293b;
        color: #38bdf8;
      }
      .ive-cmd-cat {
        font-size: 10.5px;
        color: #64748b;
        font-weight: 700;
      }
    `;
    document.head.appendChild(style);
  }

  // 1. Web Audio Casio micro-click + Android vibrate
  let audioCtx = null;
  let soundOn = localStorage.getItem(SOUND_KEY) === '1';

  function playKeyTick(isHeavy = false) {
    if (!soundOn) return;
    try {
      if (navigator.vibrate) navigator.vibrate(isHeavy ? 14 : 8);
    } catch (_e) {}
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(isHeavy ? 620 : 980, now);
      osc.frequency.exponentialRampToValueAtTime(isHeavy ? 180 : 280, now + 0.024);
      gain.gain.setValueAtTime(isHeavy ? 0.11 : 0.065, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.028);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.03);
    } catch (_e) {}
  }

  // 2. Screen Wake Lock for Exam Paper Mode
  let wakeLock = null;
  async function syncWakeLock(shouldHold) {
    const badge = document.getElementById('iveWakeBadge');
    if (!('wakeLock' in navigator)) {
      if (badge) badge.classList.remove('show');
      return;
    }
    try {
      if (shouldHold && !wakeLock) {
        wakeLock = await navigator.wakeLock.request('screen');
        wakeLock.addEventListener('release', () => {
          wakeLock = null;
          if (badge) badge.classList.remove('show');
        });
        if (badge) badge.classList.add('show');
      } else if (!shouldHold && wakeLock) {
        await wakeLock.release();
        wakeLock = null;
        if (badge) badge.classList.remove('show');
      }
    } catch (_e) {
      if (badge) badge.classList.remove('show');
    }
  }


  async function runGuidedTour(force) {
    try {
      if (!force && localStorage.getItem(TOUR_DONE_KEY) === '1') return;
      const [{ driver }] = await Promise.all([
        import('driver.js'),
        import('driver.js/dist/driver.css')
      ]);
      const candidates = [
        {
          element: '#btnModePaper',
          popover: {
            title: '1/4 · 試卷模式（A4 考卷＋倒數防鎖屏）',
            description: '一鍵切換仿真實考場 A4 試卷介面，自動鎖定提示並開啟倒數計時器與螢幕防鎖屏。'
          }
        },
        {
          element: '#btnCalcFullscreen',
          popover: {
            title: '2/4 · 全螢幕 Casio 計數機',
            description: '手機或 iPad 一按滿屏放大 Casio 鍵盤，練習模式下仲有內置 PRGM 入數提示條。'
          }
        },
        {
          element: '#btnDualScreenP2p',
          popover: {
            title: '3/4 · iPad＋iPhone 雙屏即時聯機',
            description: '平板掃 QR Code 變身試卷螢幕，手機變身實體感 Casio 計數機，按 EXE 即時回傳結果。'
          }
        },
        {
          element: '#btnOpenCmdPalette',
          popover: {
            title: '4/4 · ⌘K 快速指令面板',
            description: '隨時按 Ctrl+K / ⌘K（或點擊呢粒制）秒速切換科目、模式、音效同雙屏聯機。'
          }
        }
      ];
      const steps = candidates.filter((s) => {
        const el = document.querySelector(s.element);
        return Boolean(el && el.offsetParent !== null);
      });
      if (steps.length === 0) return;
      const drv = driver({
        showProgress: true,
        animate: true,
        allowClose: true,
        nextBtnText: '下一步 →',
        prevBtnText: '← 上一步',
        doneBtnText: '開始溫書 ✓',
        steps,
        onDestroyed: () => {
          try { localStorage.setItem(TOUR_DONE_KEY, '1'); } catch (_e) {}
        }
      });
      drv.drive();
    } catch (_err) {
      // Fail silently if offline/blocked
    }
  }

  function mount() {
    injectStyles();

    const shell = document.querySelector('.calc-shell');
    const isPortal = !shell;

    // Mount Sound toggle & Cmd+K button inside calculator bar (on subject pages)
    if (shell) {
      const soundBtn = document.createElement('button');
      soundBtn.id = 'btnCalcSound';
      soundBtn.type = 'button';
      soundBtn.className = 'ive-pu-btn' + (soundOn ? ' is-on' : '');
      soundBtn.title = '切換 Casio 按鍵微音效（預設靜音，Android 同步輕微震動）';
      soundBtn.textContent = soundOn ? '🔊 音' : '🔇 音';

      const cmdBtn = document.createElement('button');
      cmdBtn.id = 'btnOpenCmdPalette';
      cmdBtn.type = 'button';
      cmdBtn.className = 'ive-pu-btn';
      cmdBtn.title = '快速跳轉命令面板 (Ctrl+K / ⌘K)';
      cmdBtn.textContent = '⌘K';

      const tourBtn = document.createElement('button');
      tourBtn.id = 'btnStartTour';
      tourBtn.type = 'button';
      tourBtn.className = 'ive-pu-btn';
      tourBtn.title = '重播 4 步互動功能導覽（driver.js）';
      tourBtn.textContent = '🗺️ 導覽';

      const uxLeft = shell.querySelector('#iveUxToolbar > div:first-child');
      const calcTop = shell.querySelector('.calc-top');
      const target = uxLeft || calcTop;
      if (target) {
        target.appendChild(soundBtn);
        target.appendChild(cmdBtn);
        target.appendChild(tourBtn);
      }

      tourBtn.addEventListener('click', () => {
        tourBtn.blur();
        runGuidedTour(true);
      });

      // Auto-run 4-step tour ONCE for real first-time visitors (never during Playwright/deep-links)
      try {
        const sp = new URLSearchParams(window.location.search);
        const isDeepLink = Boolean(sp.get('mode') || sp.get('calc') || sp.get('p2p') || (window.location.hash || '').startsWith('#ive='));
        if (!navigator.webdriver && !isDeepLink && localStorage.getItem(TOUR_DONE_KEY) !== '1') {
          setTimeout(() => runGuidedTour(false), 1200);
        }
      } catch (_e) {}

      soundBtn.addEventListener('click', () => {
        soundOn = !soundOn;
        localStorage.setItem(SOUND_KEY, soundOn ? '1' : '0');
        soundBtn.classList.toggle('is-on', soundOn);
        soundBtn.textContent = soundOn ? '🔊 音' : '🔇 音';
        if (soundOn) playKeyTick(true);
        soundBtn.blur();
      });

      shell.addEventListener('pointerdown', (e) => {
        const btn = e.target.closest('button');
        if (!btn || btn.id === 'btnCalcSound') return;
        const heavy = btn.classList.contains('key-exe') || btn.getAttribute('data-act') === 'exe' || btn.getAttribute('data-calc-act') === 'exe';
        playKeyTick(heavy);
      });

      cmdBtn.addEventListener('click', () => {
        cmdBtn.blur();
        openPalette();
      });
    }

    // Mount Wake Lock badge inside Paper Mode timer group when available
    const timerGroup = document.querySelector('.ive-psh-timer-group');
    if (timerGroup && !document.getElementById('iveWakeBadge')) {
      const badge = document.createElement('span');
      badge.id = 'iveWakeBadge';
      badge.className = 'ive-wake-badge';
      badge.textContent = '☀️ 防鎖屏';
      timerGroup.appendChild(badge);
    }

    // Hold Wake Lock whenever Paper Mode timer is running
    document.addEventListener('click', (e) => {
      if (e.target.closest('[data-paper-action="timer-toggle"], [data-paper-action="exit-to-practice"], [data-paper-action="submit-grade"]')) {
        setTimeout(() => {
          const toggleEl = document.getElementById('ivePaperTimerToggle');
          const running = Boolean(toggleEl && toggleEl.classList.contains('running') && document.body.classList.contains('ive-paper-mode'));
          syncWakeLock(running);
        }, 40);
      }
    });

    // Re-acquire Wake Lock on visibility return if timer still running
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        const toggleEl = document.getElementById('ivePaperTimerToggle');
        if (toggleEl && toggleEl.classList.contains('running') && document.body.classList.contains('ive-paper-mode')) {
          syncWakeLock(true);
        }
      }
    });

    // 3. Native <dialog> Command Palette
    const dialog = document.createElement('dialog');
    dialog.id = 'iveCmdDialog';
    dialog.innerHTML = `
      <div class="ive-cmd-head">
        <span>🔍</span>
        <input id="iveCmdInput" class="ive-cmd-input" type="text" placeholder="搜尋科目、試卷模式、全螢幕計數機、聯機…" autocomplete="off">
        <span class="ive-cmd-kbd">ESC</span>
      </div>
      <div id="iveCmdList" class="ive-cmd-list"></div>
    `;
    document.body.appendChild(dialog);

    const inputEl = dialog.querySelector('#iveCmdInput');
    const listEl = dialog.querySelector('#iveCmdList');

    function buildCommands() {
      const cmds = [];
      if (!isPortal) {
        cmds.push(
          { label: '⛶ 切換全螢幕計數機（手機滿屏）', cat: '功能', run: () => { if (window.__iveToggleCalcFullscreen) window.__iveToggleCalcFullscreen(); } },
          { label: '📄 切換試卷模式（A4 考卷＋倒數計時）', cat: '模式', run: () => { const b = document.getElementById('btnModePaper'); if (b) b.click(); } },
          { label: '🌱 切換練習模式（初學者級提示中心）', cat: '模式', run: () => { const b = document.getElementById('btnPractice') || document.getElementById('btnModePractice'); if (b) b.click(); } },
          { label: '🎓 切換考試模式（防劇透鎖定）', cat: '模式', run: () => { const b = document.getElementById('btnExam') || document.getElementById('btnModeExam'); if (b) b.click(); } },
          { label: '🔗 開啟雙屏聯機（iPad 試卷 ＋ iPhone 計數機）', cat: '聯機', run: () => { const b = document.getElementById('btnDualScreenP2p'); if (b) b.click(); } },
          { label: '💡 顯示／收起計算機內置入數提示', cat: '功能', run: () => { const b = document.getElementById('btnCalcHintToggle'); if (b) b.click(); } },
          { label: '🔊 切換 Casio 按鍵音效', cat: '設定', run: () => { const b = document.getElementById('btnCalcSound'); if (b) b.click(); } },
          { label: '🗺️ 啟動 4 步互動導覽（試卷／全螢幕／雙屏／⌘K）', cat: '教學', run: () => runGuidedTour(true) },
          { label: '🖨️ 列印當前頁面／A4 試卷', cat: '功能', run: () => window.print() }
        );
      }
      cmds.push(
        { label: '🏠 返回 IVE Civil 首頁門戶', cat: '跳轉', run: () => { location.href = 'index.html'; } },
        { label: '📙 前往 CON4318 臨時工程設計', cat: '科目', run: () => { location.href = 'con4318.html'; } },
        { label: '📘 前往 CON4334 鋼結構設計', cat: '科目', run: () => { location.href = 'con4334.html'; } },
        { label: '📙 前往 CON4342 岩土與基礎工程', cat: '科目', run: () => { location.href = 'con4342.html'; } },
        { label: '📗 前往 CON4388 道路、交通與排水', cat: '科目', run: () => { location.href = 'con4388.html'; } },
        { label: '📄 直入 CON4318 試卷模式', cat: '捷徑', run: () => { location.href = 'con4318.html?mode=paper'; } },
        { label: '📄 直入 CON4334 試卷模式', cat: '捷徑', run: () => { location.href = 'con4334.html?mode=paper'; } },
        { label: '📄 直入 CON4342 試卷模式', cat: '捷徑', run: () => { location.href = 'con4342.html?mode=paper'; } },
        { label: '📄 直入 CON4388 試卷模式', cat: '捷徑', run: () => { location.href = 'con4388.html?mode=paper'; } }
      );
      return cmds;
    }

    function renderList(query) {
      const q = (query || '').trim().toLowerCase();
      const cmds = buildCommands().filter((c) => !q || c.label.toLowerCase().includes(q) || c.cat.toLowerCase().includes(q));
      listEl.innerHTML = '';
      cmds.forEach((cmd, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'ive-cmd-item' + (idx === 0 ? ' active' : '');
        const l = document.createElement('span');
        l.textContent = cmd.label;
        const cat = document.createElement('span');
        cat.className = 'ive-cmd-cat';
        cat.textContent = cmd.cat;
        b.appendChild(l);
        b.appendChild(cat);
        b.addEventListener('click', () => {
          dialog.close();
          cmd.run();
        });
        listEl.appendChild(b);
      });
    }

    function openPalette() {
      inputEl.value = '';
      renderList('');
      if (!dialog.open) dialog.showModal();
      setTimeout(() => inputEl.focus(), 20);
    }

    inputEl.addEventListener('input', () => renderList(inputEl.value));
    inputEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const first = listEl.querySelector('.ive-cmd-item');
        if (first) {
          e.preventDefault();
          first.click();
        }
      }
    });

    dialog.addEventListener('click', (e) => {
      if (e.target === dialog) dialog.close();
    });

    document.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (dialog.open) dialog.close();
        else openPalette();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
