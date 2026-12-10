import { chromium } from '@playwright/test';
const [file, out, ...specs] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });
await page.goto('file:///' + file.replace(/\\/g, '/') + '?still');
await page.waitForFunction(() => window.ready);
const shots = [];
for (const spec of specs) {
  const [name, a, b, n] = spec.split(':');
  for (let i = 0; i < +n; i++) {
    const t = +a + ((+b - +a) * i) / Math.max(1, +n - 1);
    await page.evaluate(([nm, tt]) => window.renderAt(nm, tt), [name, t]);
    shots.push(await page.locator('#big').screenshot({ path: `${out}-${name}-${i}.png` }));
  }
}
await browser.close();
