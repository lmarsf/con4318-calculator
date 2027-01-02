import fs from 'node:fs';
import path from 'node:path';

export const SUBJECT_PARTIAL_CONTEXT = {
  'con4318.html': {
    brandColor: 'text-sky-400',
    brandSubtitle: 'PROGRAMMABLE · TWO-WAY POWER',
    lcdInitialTop: '0',
    dispLabelColor: 'text-sky-300',
    altFnBtn: `<button type="button" data-calc-key="^" class="key-btn key-fn py-1.5">^</button>`,
  },
  'con4342.html': {
    brandColor: 'text-emerald-400',
    brandSubtitle: 'CON4342 GEOTECHNICAL · TWO-WAY POWER',
    lcdInitialTop: 'COMP Mode',
    dispLabelColor: 'text-teal-300',
    altFnBtn: `<button type="button" data-calc-fn="log" class="key-btn key-fn py-1.5" id="keyLog">log</button>`,
  },
  'con4388.html': {
    brandColor: 'text-emerald-400',
    brandSubtitle: 'CON4388 HIGHWAY & TRANSPORT · TWO-WAY POWER',
    lcdInitialTop: 'COMP Mode',
    dispLabelColor: 'text-teal-300',
    altFnBtn: `<button type="button" data-calc-fn="log" class="key-btn key-fn py-1.5" id="keyLog">log</button>`,
  },
};

/**
 * Resolves Handlebars-style {{> partial-name}} includes and {{var}} / {{{rawVar}}} tokens.
 * Shared between Vite build (transformIndexHtml, enforce: 'pre') and scripts/audit-static.mjs.
 */
export function renderHtmlPartials(html, fileName, rootDir = process.cwd()) {
  const partialsDir = path.join(rootDir, 'src', 'partials');
  const ctx = SUBJECT_PARTIAL_CONTEXT[path.basename(fileName)] || {};

  return html.replace(/\{\{>\s*([a-zA-Z0-9_-]+)\s*\}\}/g, (_match, partialName) => {
    const partialPath = path.join(partialsDir, `${partialName}.html`);
    if (!fs.existsSync(partialPath)) {
      throw new Error(`[vite-html-partials] Missing partial '${partialName}' at ${partialPath}`);
    }
    let tpl = fs.readFileSync(partialPath, 'utf8');
    tpl = tpl.replace(/\{\{\{\s*([a-zA-Z0-9_]+)\s*\}\}\}/g, (_m, key) => {
      if (!(key in ctx)) {
        throw new Error(`[vite-html-partials] Missing context key '${key}' for ${fileName} in partial '${partialName}'`);
      }
      return String(ctx[key]);
    });
    tpl = tpl.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_m, key) => {
      if (!(key in ctx)) {
        throw new Error(`[vite-html-partials] Missing context key '${key}' for ${fileName} in partial '${partialName}'`);
      }
      return String(ctx[key]);
    });
    return tpl;
  });
}

export function viteHtmlPartials(rootDir = process.cwd()) {
  return {
    name: 'ive-civil-html-partials',
    enforce: 'pre',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        const fileName = path.basename(ctx.filename || ctx.path || 'index.html');
        return renderHtmlPartials(html, fileName, rootDir);
      },
    },
  };
}
