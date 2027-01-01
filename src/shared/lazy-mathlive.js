/**
 * On-demand lazy loader for MathLive + Cortex Compute Engine.
 * Avoids eagerly downloading ~1.5 MB of optional formula-keyboard assets
 * on initial subject page load; loads once when the user opens the
 * "∑ 公式鍵盤" tab.
 */
const MATHLIVE_URL = 'https://cdn.jsdelivr.net/npm/mathlive@0.101.2/dist/mathlive.min.js';
const COMPUTE_ENGINE_URL = 'https://cdn.jsdelivr.net/npm/@cortex-js/compute-engine@0.26.0/dist/compute-engine.min.js';

let loadPromise = null;

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }
    const s = document.createElement('script');
    s.src = src;
    s.defer = true;
    s.crossOrigin = 'anonymous';
    s.onload = () => resolve();
    s.onerror = (err) => reject(err);
    document.head.appendChild(s);
  });
}

export function ensureMathLiveLoaded() {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.MathfieldElement && window.ComputeEngine) {
    return Promise.resolve(true);
  }
  if (!loadPromise) {
    loadPromise = Promise.all([
      loadScriptOnce(MATHLIVE_URL),
      loadScriptOnce(COMPUTE_ENGINE_URL),
    ])
      .then(() => {
        window.dispatchEvent(new CustomEvent('ive:mathlive-ready'));
        return true;
      })
      .catch(() => {
        loadPromise = null;
        return false;
      });
  }
  return loadPromise;
}

if (typeof window !== 'undefined') {
  window.ensureMathLiveLoaded = ensureMathLiveLoaded;
}
