// Renders the link-preview images (og.html) at 1200 x 630: public/og.png (English) and
// public/og-de.png (German). The logo comes from src/components/Logo.astro, so the two stay in step.
//   node scripts/og/render.mjs
import { chromium } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));
const logo = readFileSync(path.join(here, '../../src/components/Logo.astro'), 'utf8');
const viewBox = logo.match(/viewBox="([^"]+)"/)[1];
const [letters, tick] = [...logo.matchAll(/<path[^>]* d="([^"]+)"/g)].map((m) => m[1]);
const stroke = logo.match(/stroke-width="(\d+)"/)[1];

const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1300, height: 700 } });
for (const [query, file] of [['', 'og.png'], ['?lang=de', 'og-de.png']]) {
  await page.goto(pathToFileURL(path.join(here, 'og.html')).href + query);
  await page.evaluate(
    ({ viewBox, letters, tick, stroke }) => {
      const svg = document.getElementById('logo');
      svg.setAttribute('viewBox', viewBox);
      svg.innerHTML = `<path d="${letters}" fill="currentColor"/><path class="tick" d="${tick}" fill="none" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/>`;
    },
    { viewBox, letters, tick, stroke },
  );
  await page.evaluate(() => document.fonts.ready);
  const out = path.join(here, '../../public', file);
  await page.locator('#og').screenshot({ path: out });
  console.log('saved', out);
}
await browser.close();
