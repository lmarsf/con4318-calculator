import { get as idbGet, set as idbSet, del as idbDel, keys as idbKeys } from 'idb-keyval';

/**
 * Phase 8: Modern HTML5 Living Standard Progressive Enhancements
 * - IndexedDB offline mirror via idb-keyval (breaks localStorage 5 MB limit)
 * - Native Web Share API with clipboard fallback
 * - Native CompressionStream ('gzip') URL-hash state encoder/decoder (zero backend)
 * - Native Popover / Dialog / View Transition capability telemetry
 */

export const iveHtml5Caps = {
  viewTransitions: typeof document !== 'undefined' && typeof document.startViewTransition === 'function',
  popover: typeof HTMLElement !== 'undefined' && typeof HTMLElement.prototype.showPopover === 'function',
  dialog: typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal === 'function',
  webShare: typeof navigator !== 'undefined' && typeof navigator.share === 'function',
  indexedDB: typeof indexedDB !== 'undefined',
  compressionStream: typeof CompressionStream === 'function' && typeof DecompressionStream === 'function',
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
  const clean = token.replace(/^#/, '').trim();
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
    window.showToast('已複製計算分享內容到剪貼簿');
  }
  return 'copied';
}

if (typeof window !== 'undefined') {
  window.iveHtml5Caps = iveHtml5Caps;
  window.iveIdbMirror = iveIdbMirror;
  window.encodeHashState = encodeHashState;
  window.decodeHashState = decodeHashState;
  window.shareCalcResult = shareCalcResult;
}
