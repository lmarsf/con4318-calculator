/**
 * IVE Civil Portal — Phase 34: Structural Blueprint × Precision Instrument Redesign (結構藍圖 × 精密儀器)
 * - Unified cool-slate blueprint palette (eliminates Navy vs. Zinc #111114 mismatch).
 * - Locked 3-tier border-radius scale: 6px (controls/tags), 10px (inner cards), 14px (outer containers).
 * - Sole emerald CTA (#059669 / #10b981), secondary buttons #1A2230 w/ 14% white border, >=6:1 text contrast.
 * - 24px subtle blueprint drafting grid (opacity 0.04) + asymmetric 7:5 Hero w/ Casio LCD status readout.
 * - Anti-slop: solid white H1 + monospace emerald accent, zero OS native emojis (1.5px stroke SVGs).
 * - Zero inline on*= handlers, zero eval/Function(), strict SHA-256 CSP compatible.
 */
(function initIveBlueprintHome() {
  if (typeof document === 'undefined' || window.__iveHomeMinimalInit) return;
  if (!document.getElementById('subjects')) return;
  window.__iveHomeMinimalInit = true;

  const STYLE_ID = 'iveHomeBlueprintStyle';

  const SVG_ICONS = {
    math: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="12" x2="10" y2="12"/><line x1="14" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="10" y2="16"/><line x1="14" y1="16" x2="16" y2="16"/></svg>',
    sync: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>',
    key: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/></svg>',
    layers: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>'
  };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      :root {
        --bp-bg: #080d17;
        --bp-surface-1: #0e1624;
        --bp-surface-2: #141e2e;
        --bp-btn-sec: #1a2230;
        --bp-border: rgba(255, 255, 255, 0.12);
        --bp-border-strong: rgba(255, 255, 255, 0.14);
        --bp-accent: #059669;
        --bp-accent-hi: #10b981;
        --bp-text: #f8fafc;
        --bp-text-sec: #a6b4c8; /* >= 6:1 contrast on #080d17 & #0e1624 */
      }

      /* Unified Cool-Slate Canvas + Subtle 24px Structural Blueprint Grid */
      body {
        background-color: var(--bp-bg) !important;
        background-image:
          linear-gradient(to right, rgba(255, 255, 255, 0.04) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(255, 255, 255, 0.04) 1px, transparent 1px) !important;
        background-size: 24px 24px !important;
        color: var(--bp-text) !important;
      }

      header {
        background: rgba(8, 13, 23, 0.88) !important;
        border-bottom: 1px solid var(--bp-border) !important;
      }

      main {
        padding-top: 32px !important;
        padding-bottom: 48px !important;
      }

      /* Unify ALL section containers from Zinc #111114 to Cool-Slate #0E1624 (14px outer radius) */
      #subjects article,
      #features > div > div,
      #mathSandbox,
      #mathSandbox > div,
      #pricing > div,
      #syncHubSection {
        background: var(--bp-surface-1) !important;
        border-color: var(--bp-border) !important;
        border-radius: 14px !important;
        box-shadow: none !important;
      }

      /* Inner cards / input strips (10px radius) */
      #syncSubjGrid > *,
      #mathSandbox .bg-\\[\\#09090B\\],
      #syncHubSection .bg-\\[\\#09090B\\] {
        background: var(--bp-surface-2) !important;
        border-color: var(--bp-border) !important;
        border-radius: 10px !important;
      }

      /* Locked 6px radius for controls, inputs, badges, primary buttons */
      .btn-primary,
      button,
      input,
      textarea,
      select {
        border-radius: 6px !important;
      }

      /* Single Emerald Primary CTA language */
      .btn-primary {
        background: var(--bp-accent) !important;
        color: #ffffff !important;
        border: 1px solid rgba(16, 185, 129, 0.45) !important;
        box-shadow: none !important;
      }
      .btn-primary:hover {
        background: #047857 !important;
      }

      /* Secondary text & footer contrast >= 6:1 */
      footer,
      footer p,
      .text-slate-400,
      .text-slate-500,
      .text-zinc-400,
      .text-zinc-500 {
        color: var(--bp-text-sec) !important;
      }
      footer {
        border-top: 1px solid var(--bp-border) !important;
        background: rgba(8, 13, 23, 0.72);
        padding: 22px 16px !important;
      }

      /* Asymmetric 7:5 Precision Instrument Hero */
      #iveBlueprintHero {
        display: grid;
        grid-template-columns: 1fr;
        gap: 20px;
        align-items: center;
        margin: 0 0 28px 0;
        padding: 22px 24px;
        border-radius: 14px;
        border: 1px solid var(--bp-border);
        background: linear-gradient(135deg, rgba(14, 22, 36, 0.92) 0%, rgba(10, 17, 29, 0.92) 100%);
      }
      @media (min-width: 900px) {
        #iveBlueprintHero {
          grid-template-columns: 7fr 5fr;
          padding: 28px 32px;
        }
      }
      .ive-bp-kicker {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.08em;
        color: var(--bp-accent-hi);
        margin-bottom: 10px;
      }
      .ive-bp-kicker::before {
        content: '';
        width: 7px;
        height: 7px;
        border-radius: 999px;
        background: var(--bp-accent-hi);
      }
      .ive-bp-h1 {
        font-size: clamp(1.7rem, 3.2vw, 2.35rem);
        font-weight: 900;
        line-height: 1.2;
        letter-spacing: -0.025em;
        color: #f8fafc;
        margin: 0 0 10px 0;
      }
      .ive-bp-h1 span {
        font-family: 'JetBrains Mono', ui-monospace, monospace;
        color: var(--bp-accent-hi);
        font-weight: 800;
      }
      .ive-bp-sub {
        font-size: 0.92rem;
        line-height: 1.65;
        color: var(--bp-text-sec);
        margin: 0 0 18px 0;
        max-width: 52ch;
      }
      .ive-bp-ctas {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }
      .ive-bp-cta-pri {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 9px 18px;
        border-radius: 6px;
        background: var(--bp-accent);
        color: #ffffff;
        font-size: 13px;
        font-weight: 800;
        text-decoration: none;
        border: 1px solid rgba(16, 185, 129, 0.45);
      }
      .ive-bp-cta-pri:hover { background: #047857; }
      .ive-bp-cta-sec {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 9px 16px;
        border-radius: 6px;
        background: var(--bp-btn-sec);
        color: #e2e8f0;
        font-size: 13px;
        font-weight: 700;
        text-decoration: none;
        border: 1px solid var(--bp-border-strong);
      }
      .ive-bp-cta-sec:hover {
        border-color: rgba(16, 185, 129, 0.55);
        color: #ffffff;
      }

      /* Right-hand Casio LCD Instrument Readout Panel */
      .ive-bp-lcd {
        background: #0a111d;
        border: 1px solid var(--bp-border-strong);
        border-radius: 10px;
        padding: 14px 16px;
        font-family: 'JetBrains Mono', ui-monospace, monospace;
      }
      .ive-bp-lcd-bar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.06em;
        color: var(--bp-text-sec);
        border-bottom: 1px solid var(--bp-border);
        padding-bottom: 8px;
        margin-bottom: 12px;
      }
      .ive-bp-lcd-status {
        color: var(--bp-accent-hi);
      }
      .ive-bp-lcd-screen {
        background: #9ead8c;
        color: #111811;
        border-radius: 6px;
        padding: 10px 12px;
        margin-bottom: 12px;
        border: 1px solid rgba(0, 0, 0, 0.25);
      }
      .ive-bp-lcd-meta {
        font-size: 9.5px;
        font-weight: 800;
        letter-spacing: 0.06em;
        opacity: 0.78;
        margin-bottom: 4px;
      }
      .ive-bp-lcd-val {
        font-size: 17px;
        font-weight: 900;
        text-align: right;
        letter-spacing: 0.03em;
      }
      .ive-bp-specs {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 8px;
      }
      .ive-bp-spec {
        background: var(--bp-surface-2);
        border: 1px solid var(--bp-border);
        border-radius: 6px;
        padding: 7px 9px;
      }
      .ive-bp-spec-k {
        font-size: 10px;
        color: var(--bp-text-sec);
      }
      .ive-bp-spec-v {
        font-size: 12.5px;
        font-weight: 800;
        color: #f8fafc;
        margin-top: 1px;
      }

      /* Hide original stacked centered hero & redundant KPI strip */
      main > section:first-of-type,
      main > section.reveal.grid.grid-cols-2 {
        display: none !important;
      }

      #subjects {
        margin-top: 0 !important;
      }
      #subjects > div:first-child {
        margin-bottom: 14px !important;
      }
      #subjects article {
        transition: border-color 0.16s ease, transform 0.16s ease !important;
      }
      #subjects article:hover {
        border-color: rgba(16, 185, 129, 0.55) !important;
        transform: translateY(-2px);
      }

      /* Clean Blueprint Engineering Tool Dock */
      #iveHomeDock {
        margin: 24px auto 8px;
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        align-items: center;
        gap: 8px;
        padding: 6px;
        max-width: 640px;
        border-radius: 10px;
        background: var(--bp-surface-1);
        border: 1px solid var(--bp-border);
      }
      .ive-hd-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        border: 1px solid transparent;
        background: transparent;
        color: var(--bp-text-sec);
        border-radius: 6px !important;
        padding: 7px 13px;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
        transition: all 0.15s ease;
        white-space: nowrap;
        touch-action: manipulation;
      }
      .ive-hd-pill:hover {
        color: #f8fafc;
        background: var(--bp-btn-sec);
        border-color: var(--bp-border-strong);
      }
      .ive-hd-pill.active {
        background: var(--bp-accent);
        color: #ffffff;
        border-color: rgba(16, 185, 129, 0.55);
      }

      .ive-home-sec-collapsed {
        display: none !important;
      }
      #features, #mathSandbox, #pricing, #syncHubSection {
        margin-top: 20px !important;
      }
    `;
    document.head.appendChild(style);
  }

  function buildBlueprintHero() {
    const hero = document.createElement('section');
    hero.id = 'iveBlueprintHero';
    hero.setAttribute('aria-label', '工程儀表板概覽');
    hero.innerHTML = `
      <div>
        <div class="ive-bp-kicker">IVE CIVIL · HK CODE &amp; CASIO FX-50FH / 3650P</div>
        <h1 class="ive-bp-h1">IVE 土木工程<br><span>Casio</span> 實戰模擬平台</h1>
        <p class="ive-bp-sub">專為香港 IVE 土木工程高級文憑打造：結合歷屆試卷模擬、見字入數防呆計數機、iPad＋iPhone 雙屏聯機與拖拉滑桿物理實驗室，打開瀏覽器免費任練。</p>
        <div class="ive-bp-ctas">
          <a href="#subjects" class="ive-bp-cta-pri">開始免費試用模擬器 →</a>
          <a href="con4334.html?mode=paper" class="ive-bp-cta-sec">直入 CON4334 試卷模式</a>
        </div>
      </div>
      <div class="ive-bp-lcd" aria-label="Casio 狀態預覽">
        <div class="ive-bp-lcd-bar">
          <span>CASIO · fx-50FH / fx-3650P</span>
          <span class="ive-bp-lcd-status">DEG · FIX 3 · PROG READY</span>
        </div>
        <div class="ive-bp-lcd-screen">
          <div class="ive-bp-lcd-meta">COMP &nbsp; D &nbsp; Math &nbsp; PROG 1–7</div>
          <div class="ive-bp-lcd-val">M_b = p_b · S_x</div>
        </div>
        <div class="ive-bp-specs">
          <div class="ive-bp-spec">
            <div class="ive-bp-spec-k">已驗證程式</div>
            <div class="ive-bp-spec-v">20 組 PRGM</div>
          </div>
          <div class="ive-bp-spec">
            <div class="ive-bp-spec-k">安全標準</div>
            <div class="ive-bp-spec-v">SHA-256 CSP</div>
          </div>
          <div class="ive-bp-spec">
            <div class="ive-bp-spec-k">聯機模式</div>
            <div class="ive-bp-spec-v">WebRTC 雙屏</div>
          </div>
          <div class="ive-bp-spec">
            <div class="ive-bp-spec-k">離線架構</div>
            <div class="ive-bp-spec-v">PWA 100dvh</div>
          </div>
        </div>
      </div>
    `;
    return hero;
  }

  function mount() {
    injectStyles();

    const subjects = document.getElementById('subjects');
    if (!subjects) return;

    // Insert asymmetric Blueprint Instrument Hero right above #subjects
    const bpHero = buildBlueprintHero();
    subjects.insertAdjacentElement('beforebegin', bpHero);

    const SECTIONS = [
      { id: 'mathSandbox', label: '公式沙盒', icon: SVG_ICONS.math },
      { id: 'syncHubSection', label: '錯題同步', icon: SVG_ICONS.sync },
      { id: 'pricing', label: '授權試算', icon: SVG_ICONS.key },
      { id: 'features', label: '核心升級', icon: SVG_ICONS.layers }
    ];

    const available = SECTIONS.filter((s) => document.getElementById(s.id));
    if (available.length === 0) return;

    // Collapse secondary sections by default for calm above-the-fold focus
    available.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) el.classList.add('ive-home-sec-collapsed');
    });

    const dock = document.createElement('nav');
    dock.id = 'iveHomeDock';
    dock.setAttribute('aria-label', '進階工具');

    let activeId = null;

    function selectSection(id) {
      activeId = activeId === id ? null : id;
      available.forEach((s) => {
        const el = document.getElementById(s.id);
        if (el) el.classList.toggle('ive-home-sec-collapsed', s.id !== activeId);
      });
      Array.from(dock.querySelectorAll('.ive-hd-pill')).forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-sec-id') === activeId);
      });
      if (activeId) {
        const target = document.getElementById(activeId);
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    available.forEach((s) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ive-hd-pill';
      b.setAttribute('data-sec-id', s.id);
      b.innerHTML = `${s.icon}<span>${s.label}</span>`;
      b.addEventListener('click', () => {
        selectSection(s.id);
        b.blur();
      });
      dock.appendChild(b);
    });

    subjects.insertAdjacentElement('afterend', dock);

    // Clicking any header anchor (#mathSandbox, #syncHubSection, #pricing, #features) auto-expands it
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a) return;
      const h = (a.getAttribute('href') || '').slice(1);
      if (available.some((s) => s.id === h)) {
        activeId = null;
        selectSection(h);
      }
    });

    const initHash = (window.location.hash || '').slice(1);
    if (available.some((s) => s.id === initHash)) {
      selectSection(initHash);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
