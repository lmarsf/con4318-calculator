import { test, expect } from '@playwright/test';

const PAGES = [
  { path: '/index.html', name: 'Portal Home', hasMath: false },
  { path: '/con4318.html', name: 'CON4318 Temporary Works', hasMath: true },
  { path: '/con4334.html', name: 'CON4334 Steelwork Design', hasMath: true },
  { path: '/con4342.html', name: 'CON4342 Geotechnical', hasMath: true },
  { path: '/con4388.html', name: 'CON4388 Highway & Transport', hasMath: true },
];

for (const p of PAGES) {
  test(`${p.name} (${p.path}) loads cleanly with shared modules`, async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const res = await page.goto(p.path, { waitUntil: 'domcontentloaded' });
    expect(res?.status()).toBe(200);

    // Wait for ES module scripts to finish attaching globals
    await page.waitForFunction(() => Boolean(window.IveLicense));

    // Verify unified 25-scope license registry
    const scopeCheck = await page.evaluate(() => ({
      count: window.IveLicense.VALID_SCOPES.length,
      has4342P7: window.IveLicense.VALID_SCOPES.includes('4342P7'),
      hasCON4388: window.IveLicense.VALID_SCOPES.includes('CON4388'),
    }));
    expect(scopeCheck.count).toBe(25);
    expect(scopeCheck.has4342P7).toBe(true);
    expect(scopeCheck.hasCON4388).toBe(true);

    // Verify zero-eval safeEvalMath on all 4 subject simulator pages
    if (p.hasMath) {
      await page.waitForFunction(() => typeof window.safeEvalMath === 'function');
      const mathCheck = await page.evaluate(() => {
        const sin30 = window.safeEvalMath('__sin(30)');
        const pow = window.safeEvalMath('2 ** 3 ** 2');
        let blocked = false;
        try {
          window.safeEvalMath('alert(1)');
        } catch {
          blocked = true;
        }
        return { sin30, pow, blocked };
      });
      expect(Math.abs(mathCheck.sin30 - 0.5)).toBeLessThan(1e-9);
      expect(mathCheck.pow).toBe(512);
      expect(mathCheck.blocked).toBe(true);
    }

    // Verify con4388 never writes con4342_* storage keys
    if (p.path === '/con4388.html') {
      const foreignKeys = await page.evaluate(() =>
        Object.keys(localStorage).filter((k) => k.startsWith('con4342_'))
      );
      expect(foreignKeys).toEqual([]);
    }

    expect(pageErrors, `Uncaught page errors on ${p.path}`).toEqual([]);
  });
}

test('Built PWA manifest, Service Worker, and PNG icons are served', async ({ request }) => {
  for (const asset of [
    '/manifest.webmanifest',
    '/sw.js',
    '/icon.svg',
    '/apple-touch-icon.png',
    '/pwa-192x192.png',
    '/pwa-512x512.png',
    '/pwa-maskable-512x512.png',
  ]) {
    const res = await request.get(asset);
    expect(res.status(), `Expected 200 for ${asset}`).toBe(200);
  }
});
