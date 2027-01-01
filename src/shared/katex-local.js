/**
 * Local Vite-bundled KaTeX runtime + stylesheet + WOFF2 fonts.
 * Eliminates external CDN dependency for KaTeX so math equations render
 * 100% offline on first cold start via Workbox precaching.
 */
import katex from 'katex';
import 'katex/dist/katex.min.css';

if (typeof window !== 'undefined') {
  window.katex = katex;
  window.dispatchEvent(new CustomEvent('ive:katex-ready'));
  if (typeof window.refreshCalcSheetKatex34 === 'function') {
    try { window.refreshCalcSheetKatex34(); } catch {}
  }
}

export default katex;
