import { createHash } from 'node:crypto';
import { basename } from 'node:path';

/**
 * Zero-dependency Vite MPA CSP SHA-256 Guard plugin.
 * For each opted-in HTML page (where all inline on*= event handlers have been
 * migrated to Event Delegation), hashes every inline <script> body during build
 * and replaces `'unsafe-inline'` in `script-src` with exact `'sha256-...'` hashes.
 *
 * Compatible with vite-plugin-sri-gen and vite-plugin-pwa in MPA builds.
 */
export function viteCspHash({ pages = [] } = {}) {
  const allowSet = new Set(pages.map((p) => basename(p)));
  return {
    name: 'ive-vite-csp-hash',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const pageName = basename(ctx?.filename || ctx?.path || '');
        if (!allowSet.has(pageName)) return html;

        const hashes = [];
        const scriptRe = /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi;
        let m;
        while ((m = scriptRe.exec(html)) !== null) {
          const body = m[1];
          if (!body || !body.trim()) continue;
          const digest = createHash('sha256').update(body, 'utf8').digest('base64');
          hashes.push(`'sha256-${digest}'`);
        }

        if (hashes.length === 0) return html;

        const cspRe = /(<meta\s+http-equiv="Content-Security-Policy"[^>]*content=")([^"]+)("[^>]*>)/i;
        return html.replace(cspRe, (_full, prefix, policy, suffix) => {
          const tightened = policy.replace(
            /(script-src\s+[^;]*?)'unsafe-inline'/i,
            `$1${hashes.join(' ')}`
          );
          return `${prefix}${tightened}${suffix}`;
        });
      },
    },
  };
}
