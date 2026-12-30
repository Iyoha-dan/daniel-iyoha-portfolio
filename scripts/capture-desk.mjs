// Retakes src/assets/desk.webp, the picture the Playground band shows before its 3D desk loads.
// Run it after any change to the desk, with the dev server on:  node scripts/capture-desk.mjs
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const out = process.argv[2] ?? 'src/assets/desk.webp';
const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--use-angle=d3d11'] });
const page = await browser.newPage({ viewport: { width: 1300, height: 860 }, deviceScaleFactor: 1.5 });
await page.goto('http://localhost:4371/404');
await page.evaluate(async () => {
  document.head.querySelectorAll('style, link').forEach((el) => el.remove());
  document.documentElement.style.cssText = document.body.style.cssText = 'margin:0;background:transparent';
  document.body.innerHTML = '<style>canvas{display:block;width:100%;height:100%}</style><div id="c" style="position:relative;width:1300px;height:860px"></div><span id="t" hidden></span>';
  const { createDesk } = await import('/src/scripts/desk-scene.ts');
  await new Promise((onReady) =>
    createDesk({ container: document.querySelector('#c'), tag: document.querySelector('#t'), names: {}, reduceMotion: false, dark: false, arrival: false, onPick() {}, onReady }),
  );
});
await page.waitForTimeout(800);
await sharp(await page.locator('#c').screenshot({ omitBackground: true })).webp({ quality: 88, alphaQuality: 90 }).toFile(out);
console.log('saved', out);
await browser.close();
