/**
 * Single-source-of-truth offline license checksum & scope registry
 * shared across all 5 IVE Civil portal pages.
 */

export const LICENSE_SALT = 'EC-A7227BF7393B79B4';
export const LIC_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const LIC_STORAGE_KEY = 'examcalc_unlocked_scopes_v1';
export const CODE_XOR_KEY = 'CON4318-FPS-3714615-LOCK';

export const VALID_SCOPES = Object.freeze([
  'PROG1', 'PROG2', 'PROG3', 'PROG4', 'CON4318',
  '4342P1', '4342P2', '4342P3', '4342P4', '4342P5', '4342P6', '4342P7', 'CON4342',
  '4334P1', '4334P2A', '4334P2B', '4334P3', '4334P4', 'CON4334',
  '4388P1', '4388P2', '4388P3', '4388P4', 'CON4388',
  'ALL',
]);

export function computeChecksum(scope, code) {
  const input = `EC:${scope}:${code}:${LICENSE_SALT}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }
  const combined = (h1 ^ h2) >>> 0;
  let out = '';
  let n = combined;
  for (let i = 0; i < 4; i++) {
    out += LIC_ALPHABET[n % LIC_ALPHABET.length];
    n = Math.floor(n / LIC_ALPHABET.length) + ((h1 >>> (i * 5)) & 0x1f);
  }
  return out;
}

export function verifyLicenseKey(raw, formatHint = 'EC-SCOPE-XXXX-XXXX') {
  const cleaned = String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  const parts = cleaned.split('-');
  if (parts.length !== 4 || parts[0] !== 'EC') {
    return { valid: false, reason: `格式錯誤（應為 ${formatHint}）` };
  }
  const [, scope, code, chk] = parts;
  if (!VALID_SCOPES.includes(scope)) {
    return { valid: false, reason: '無效的解鎖範圍' };
  }
  if (code.length !== 4 || chk.length !== 4) {
    return { valid: false, reason: '授權碼長度錯誤' };
  }
  for (const ch of code + chk) {
    if (!LIC_ALPHABET.includes(ch)) {
      return { valid: false, reason: '包含無效字元' };
    }
  }
  if (computeChecksum(scope, code) !== chk) {
    return { valid: false, reason: '授權碼核驗失敗，請檢查有否打錯字' };
  }
  return { valid: true, scope, normalized: cleaned };
}

export function getUnlockedScopes() {
  try {
    const raw = localStorage.getItem(LIC_STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function saveUnlockedScope(scope) {
  const cur = getUnlockedScopes();
  if (!cur.includes(scope)) {
    cur.push(scope);
    try {
      localStorage.setItem(LIC_STORAGE_KEY, JSON.stringify(cur));
    } catch {}
  }
  return cur;
}

if (typeof window !== 'undefined') {
  window.IveLicense = {
    LICENSE_SALT,
    LIC_ALPHABET,
    LIC_STORAGE_KEY,
    CODE_XOR_KEY,
    VALID_SCOPES,
    computeChecksum,
    verifyLicenseKey,
    getUnlockedScopes,
    saveUnlockedScope,
  };
  window.computeChecksum = computeChecksum;
  window.verifyLicenseKey = verifyLicenseKey;
  window.getUnlockedScopes = getUnlockedScopes;
  window.saveUnlockedScope = saveUnlockedScope;
  window.dispatchEvent(new CustomEvent('ive:license-ready'));
}
