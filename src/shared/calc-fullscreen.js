/**
 * One-Tap Fullscreen + Mobile 100dvh Adaptive Large Keypad for Casio fx-50FH / fx-3650P Simulator
 * Shared across CON4334, CON4342, and CON4388 (CON4318 excluded by design).
 * Zero inline event handlers (strict SHA-256 CSP compatible).
 * Uses a body-level Portal + sibling hide so iOS Safari never leaks background overflow on the right edge.
 */
(function initIveCalcFullscreen() {
  if (typeof document === 'undefined' || window.__iveCalcFsInit) return;
  if (/con4318/i.test(window.location.pathname || '')) return;
  window.__iveCalcFsInit = true;

  const STYLE_ID = 'iveCalcFsStyle';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .calc-shell button { touch-action: manipulation; }

      .ive-calc-fs-btn {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 3px 8px;
        border-radius: 6px;
        border: 1px solid rgba(148, 163, 184, 0.45);
        background: rgba(30, 41, 59, 0.92);
        color: #e2e8f0;
        font-size: 10.5px;
        font-weight: 700;
        line-height: 1.25;
        cursor: pointer;
        transition: background 0.15s ease, border-color 0.15s ease, transform 0.08s ease;
        white-space: nowrap;
      }
      .ive-calc-fs-btn:hover {
        background: rgba(51, 65, 85, 0.98);
        border-color: rgba(147, 197, 253, 0.7);
      }
      .ive-calc-fs-btn.is-active {
        background: #dc2626;
        border-color: #f87171;
        color: #ffffff;
      }
      .ive-calc-fs-btn.is-active:hover {
        background: #b91c1c;
      }

      /* Lock root & hide background page siblings so iOS Safari collapses any wide-table overflow */
      html.ive-calc-fs-active,
      body.ive-calc-fs-active {
        margin: 0 !important;
        padding: 0 !important;
        width: 100% !important;
        max-width: 100% !important;
        height: 100dvh !important;
        overflow: hidden !important;
        overscroll-behavior: none !important;
        background: #0f172a !important;
      }

      body.ive-calc-fs-active > :not(#iveCalcFsPortal) {
        display: none !important;
      }

      #iveCalcFsPortal {
        position: fixed !important;
        inset: 0 !important;
        z-index: 2147483000 !important;
        width: 100% !important;
        max-width: none !important;
        height: 100dvh !important;
        max-height: 100dvh !important;
        background: #0f172a !important;
        display: flex !important;
        flex-direction: column !important;
        margin: 0 !important;
        padding: 0 !important;
        overflow: hidden !important;
      }

      #iveCalcFsPortal > .calc-shell.ive-calc-fullscreen {
        position: relative !important;
        inset: auto !important;
        width: 100% !important;
        max-width: none !important;
        height: 100% !important;
        max-height: 100% !important;
        flex: 1 1 auto !important;
        margin: 0 !important;
        border-radius: 0 !important;
        border: none !important;
        box-shadow: none !important;
        display: flex !important;
        flex-direction: column !important;
        overflow-y: auto !important;
        overflow-x: hidden !important;
        -webkit-overflow-scrolling: touch;
        background: #0f172a !important;
        box-sizing: border-box !important;
        padding: max(10px, env(safe-area-inset-top)) max(12px, env(safe-area-inset-right)) max(14px, env(safe-area-inset-bottom)) max(12px, env(safe-area-inset-left)) !important;
        gap: 6px;
      }

      #iveCalcFsPortal > .calc-shell.ive-calc-fullscreen > * {
        width: 100%;
        flex-shrink: 0;
        box-sizing: border-box;
      }

      @media (min-width: 640px) {
        #iveCalcFsPortal > .calc-shell.ive-calc-fullscreen > * {
          max-width: 520px;
          margin-inline: auto;
        }
      }

      /* Expand LCD slightly for better mobile readability */
      .calc-shell.ive-calc-fullscreen .lcd-frame,
      .calc-shell.ive-calc-fullscreen .lcd {
        min-height: 68px;
      }

      /* Expand numeric keypad to fill remaining mobile viewport height */
      .calc-shell.ive-calc-fullscreen .key-grid-num,
      .calc-shell.ive-calc-fullscreen .ive-fs-num-grid {
        flex: 1 1 auto !important;
        display: grid !important;
        grid-auto-rows: minmax(52px, 1fr) !important;
        gap: 8px !important;
        align-content: stretch !important;
      }

      .calc-shell.ive-calc-fullscreen .key-grid-sci,
      .calc-shell.ive-calc-fullscreen .ive-fs-sci-grid {
        gap: 6px !important;
      }

      .calc-shell.ive-calc-fullscreen .key-grid-num .key,
      .calc-shell.ive-calc-fullscreen .ive-fs-num-grid .key-btn {
        min-height: 52px !important;
        height: 100% !important;
        font-size: clamp(16px, 4.4vw, 21px) !important;
        border-radius: 10px !important;
        display: flex !important;
        align-items: center !important;
        justify-content: center !important;
      }

      .calc-shell.ive-calc-fullscreen .key-grid-sci .key,
      .calc-shell.ive-calc-fullscreen .ive-fs-sci-grid .key-btn {
        min-height: 38px !important;
        font-size: clamp(12px, 3.2vw, 15px) !important;
        border-radius: 8px !important;
      }

      .calc-shell.ive-calc-fullscreen .prog-btn {
        min-height: 40px !important;
        font-size: clamp(11px, 3vw, 13px) !important;
      }
    `;
    document.head.appendChild(style);
  }

  function mount() {
    const shell = document.querySelector('.calc-shell');
    if (!shell || document.getElementById('btnCalcFullscreen')) return;

    injectStyles();

    // Tag CON4342 / CON4388 sci & num keypad grids cleanly for fullscreen stretch
    const grids = Array.from(shell.querySelectorAll('.grid.grid-cols-5'));
    if (grids.length >= 2) {
      grids[grids.length - 2].classList.add('ive-fs-sci-grid');
      grids[grids.length - 1].classList.add('ive-fs-num-grid');
    } else if (grids.length === 1) {
      grids[0].classList.add('ive-fs-num-grid');
    }

    const btn = document.createElement('button');
    btn.id = 'btnCalcFullscreen';
    btn.type = 'button';
    btn.className = 'ive-calc-fs-btn';
    btn.title = '切換計算機全螢幕（手機滿屏自適應大鍵盤）';
    btn.setAttribute('aria-pressed', 'false');
    btn.textContent = '⛶ 全螢幕';

    // Mount cleanly in the calculator header bar
    const uxLeft = shell.querySelector('#iveUxToolbar > div:first-child');
    const calcTop = shell.querySelector('.calc-top');
    if (uxLeft) {
      uxLeft.appendChild(btn);
    } else if (calcTop) {
      calcTop.appendChild(btn);
    } else {
      shell.insertBefore(btn, shell.firstChild);
    }

    let isFullscreen = false;
    let savedScrollY = 0;
    let anchorComment = null;
    let portalEl = null;

    const applyState = (active) => {
      const next = Boolean(active);
      if (next === isFullscreen) return;
      isFullscreen = next;

      if (isFullscreen) {
        savedScrollY = window.scrollY || window.pageYOffset || 0;
        if (!anchorComment) {
          anchorComment = document.createComment('ive-calc-fs-anchor');
        }
        if (shell.parentNode && !anchorComment.parentNode) {
          shell.parentNode.insertBefore(anchorComment, shell);
        }
        if (!portalEl) {
          portalEl = document.createElement('div');
          portalEl.id = 'iveCalcFsPortal';
        }
        portalEl.appendChild(shell);
        if (!portalEl.parentNode) {
          document.body.appendChild(portalEl);
        }
        shell.classList.add('ive-calc-fullscreen');
        document.documentElement.classList.add('ive-calc-fs-active');
        document.body.classList.add('ive-calc-fs-active');
        window.scrollTo(0, 0);
        shell.scrollTop = 0;
      } else {
        document.documentElement.classList.remove('ive-calc-fs-active');
        document.body.classList.remove('ive-calc-fs-active');
        shell.classList.remove('ive-calc-fullscreen');
        if (anchorComment && anchorComment.parentNode) {
          anchorComment.parentNode.insertBefore(shell, anchorComment);
          anchorComment.parentNode.removeChild(anchorComment);
        }
        if (portalEl && portalEl.parentNode) {
          portalEl.parentNode.removeChild(portalEl);
        }
        window.scrollTo(0, savedScrollY);
      }

      btn.classList.toggle('is-active', isFullscreen);
      btn.setAttribute('aria-pressed', isFullscreen ? 'true' : 'false');
      btn.textContent = isFullscreen ? '✕ 退出全螢幕' : '⛶ 全螢幕';
    };

    const toggleFullscreen = async () => {
      const next = !isFullscreen;
      applyState(next);
      try {
        if (next) {
          if (document.documentElement && typeof document.documentElement.requestFullscreen === 'function' && !document.fullscreenElement) {
            await document.documentElement.requestFullscreen();
          }
        } else if (document.fullscreenElement && typeof document.exitFullscreen === 'function') {
          await document.exitFullscreen();
        }
      } catch (_err) {
        // Graceful fallback: Portal + 100dvh fullscreen works edge-to-edge on iOS Safari
      }
    };

    // Expose clean helper so Paper Mode's floating calculator button can reuse the exact same Portal
    window.__iveToggleCalcFullscreen = toggleFullscreen;

    btn.addEventListener('click', () => {
      btn.blur();
      toggleFullscreen();
    });

    document.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape' && isFullscreen) {
        applyState(false);
      }
    });

    document.addEventListener('fullscreenchange', () => {
      if (!document.fullscreenElement && isFullscreen) {
        applyState(false);
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();
