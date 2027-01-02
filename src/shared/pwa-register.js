import { registerSW } from 'virtual:pwa-register';

function showUpdateBanner(applyUpdate) {
  if (document.getElementById('ive-pwa-update-banner')) return;

  const bar = document.createElement('div');
  bar.id = 'ive-pwa-update-banner';
  bar.setAttribute('role', 'status');
  bar.style.cssText = [
    'position:fixed',
    'left:50%',
    'bottom:20px',
    'transform:translateX(-50%)',
    'z-index:99999',
    'display:flex',
    'align-items:center',
    'gap:12px',
    'padding:10px 16px',
    'border-radius:12px',
    'background:#111114',
    'color:#F4F4F5',
    'border:1px solid #10B981',
    'box-shadow:0 10px 30px rgba(0,0,0,0.45)',
    'font-family:"Noto Sans TC",system-ui,sans-serif',
    'font-size:13px',
    'font-weight:600',
  ].join(';');

  const label = document.createElement('span');
  label.textContent = '發現新版本模擬器與題庫，點擊即時套用';

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = '立即更新';
  btn.style.cssText = [
    'background:#10B981',
    'color:#052E16',
    'border:none',
    'border-radius:8px',
    'padding:6px 12px',
    'font-weight:800',
    'cursor:pointer',
  ].join(';');
  btn.addEventListener('click', () => {
    btn.disabled = true;
    btn.textContent = '更新中…';
    applyUpdate(true);
  });

  const dismiss = document.createElement('button');
  dismiss.type = 'button';
  dismiss.textContent = '✕';
  dismiss.setAttribute('aria-label', '稍後再更新');
  dismiss.style.cssText = [
    'background:transparent',
    'color:#A1A1AA',
    'border:none',
    'font-size:14px',
    'cursor:pointer',
    'padding:2px 4px',
  ].join(';');
  dismiss.addEventListener('click', () => bar.remove());

  bar.append(label, btn, dismiss);
  document.body.appendChild(bar);
}

if (!window.__ivePwaRegistered) {
  window.__ivePwaRegistered = true;

  // Auto-reload once when a newly deployed SW takes control of an already-cached tab
  if ('serviceWorker' in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloading = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloading) return;
      try {
        const lastReload = Number(sessionStorage.getItem('ive_sw_last_reload') || 0);
        if (Date.now() - lastReload < 10000) return;
        sessionStorage.setItem('ive_sw_last_reload', String(Date.now()));
      } catch { /* ignore storage errors */ }
      reloading = true;
      window.location.reload();
    });
  }

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      if (typeof window.updatePwaStatusUI === 'function') {
        window.updatePwaStatusUI('update');
      }
      showUpdateBanner(updateSW);
    },
    onOfflineReady() {
      if (typeof window.updatePwaStatusUI === 'function') {
        window.updatePwaStatusUI('ready');
      }
    },
    onRegisteredSW(_swUrl, reg) {
      window.__iveSwReg = reg;
      if (typeof window.updatePwaStatusUI === 'function') {
        window.updatePwaStatusUI('ready');
      }
      if (reg && typeof reg.update === 'function') {
        // Check for new deployment whenever returning to the tab or every 5 minutes
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible') {
            reg.update().catch(() => {});
          }
        });
        setInterval(() => {
          if (document.visibilityState === 'visible') {
            reg.update().catch(() => {});
          }
        }, 5 * 60 * 1000);
      }
    },
    onRegisterError() {
      if (typeof window.updatePwaStatusUI === 'function') {
        window.updatePwaStatusUI('error');
      }
    },
  });
}
