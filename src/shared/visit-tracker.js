/**
 * Offline-safe, session-cached silent visit tracker.
 * - Immediately short-circuits when navigator.onLine === false (0 ms offline cost).
 * - Caches resolved client IP in sessionStorage to avoid redundant ipify calls across pages.
 * - Uses AbortController for clean 2.5 s timeout cancellation.
 */

const ANON_KEY = 'examcalc_anon_vid_v1';
const IP_CACHE_KEY = 'examcalc_cached_ip_v1';

function getFallbackAnonId() {
  try {
    let v = localStorage.getItem(ANON_KEY);
    if (!v) {
      v = 'anon-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      localStorage.setItem(ANON_KEY, v);
    }
    return v;
  } catch {
    return 'anon-session';
  }
}

async function fetchJsonWithTimeout(url, ms) {
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = setTimeout(() => ctrl?.abort(), ms);
  try {
    const res = await fetch(url, { cache: 'no-store', signal: ctrl?.signal });
    if (!res.ok) throw new Error('http');
    const json = await res.json();
    return json && json.ip ? String(json.ip) : '';
  } finally {
    clearTimeout(timer);
  }
}

async function resolveClientIp() {
  try {
    const cached = sessionStorage.getItem(IP_CACHE_KEY);
    if (cached) return cached;
  } catch {}

  let ip = '';
  try {
    ip = await fetchJsonWithTimeout('https://api.ipify.org?format=json', 2500);
  } catch {
    try {
      ip = await fetchJsonWithTimeout('https://api64.ipify.org?format=json', 2500);
    } catch {
      ip = '';
    }
  }

  if (ip) {
    try {
      sessionStorage.setItem(IP_CACHE_KEY, ip);
    } catch {}
    return ip;
  }
  return getFallbackAnonId();
}

function sendVisit() {
  try {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const apiUrl = window.RECEIPT_API_URL || '';
    if (!apiUrl || !apiUrl.startsWith('https://script.google.com/')) return;

    resolveClientIp().then((ip) => {
      if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
      const page = (location.pathname || '').split('/').pop() || 'index.html';
      const payload = JSON.stringify({
        action: 'visit',
        ip,
        page,
        referrer: document.referrer || 'direct',
        ua: (navigator.userAgent || '').slice(0, 120),
      });
      fetch(apiUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    });
  } catch {}
}

if (typeof window !== 'undefined' && !window.__iveVisitTrackerLoaded) {
  window.__iveVisitTrackerLoaded = true;
  if (document.readyState === 'complete') {
    setTimeout(sendVisit, 300);
  } else {
    window.addEventListener('load', () => setTimeout(sendVisit, 300), { once: true });
  }
}
