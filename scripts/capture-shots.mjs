// Takes the project screenshots in src/assets/work/ from the live sites.
// Rerun after a featured site changes:  npm run shots

import { chromium } from '@playwright/test';

const OUT = 'src/assets/work';
const sites = [
  { slug: 'wimika', url: 'https://wimika.ng' },
  { slug: 'ellanielos', url: 'https://ellanielos.com.ng' },
  { slug: 'chidinma', url: 'https://dinmajj.github.io' },
  { slug: 'drewsvisualz', url: 'https://drewsvisualz.web.app' },
  // 3D page: ask for the 3D view (reduced motion would show its still version), give the models time
  // to load, and keep its fixed live card, which is part of the design.
  { slug: 'lagos-in-3d', url: 'https://owa-lagos-3d.web.app/?view=3d&theme=light', wait: 6000, keepFixed: true },
  // Reduced motion skips its opening film; the car itself is still live 3D.
  { slug: 'supercar-teardown', url: 'https://supercar-teardown.web.app', ready: '#view.ready', wait: 6000, keepFixed: true },
  // The live storm, without its loading screen. It needs a real graphics card (see `args` below).
  { slug: 'ojo-perfume', url: 'https://ojo-perfume.web.app/?view=3d&load=0', wait: 14000, keepFixed: true },
  // Reduced motion shows Tàn's still scenes, which are pictures of the same 3D.
  { slug: 'tan-solar', url: 'https://tan-solar-lagos.web.app', keepFixed: true },
];
const only = process.argv[2];
const views = [
  { name: 'desktop', viewport: { width: 1440, height: 900 }, scale: 1 },
  { name: 'mobile', viewport: { width: 390, height: 844 }, scale: 2 },
];

// Uses the Chrome installed on this machine, so no Playwright browser download is needed.
const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--use-angle=d3d11'] });
// `npm run shots -- chidinma` retakes one site only.
for (const site of sites.filter((s) => !only || s.slug === only)) {
  for (const view of views) {
    const page = await browser.newPage({ viewport: view.viewport, deviceScaleFactor: view.scale, reducedMotion: 'reduce' });
    await page.goto(site.url, { waitUntil: site.ready ? 'load' : 'networkidle' });
    if (site.ready) await page.waitForSelector(site.ready, { timeout: 60_000 }); // a big 3D download: wait for the model itself
    // Let entrance animations and web fonts settle before the capture.
    await page.waitForTimeout(site.wait ?? 1500);
    // Hide floating corner widgets (chat launchers, host badges) so they don't cover the design.
    if (!site.keepFixed) await page.evaluate(() => {
      for (const el of document.querySelectorAll('body *')) {
        const style = getComputedStyle(el);
        if (style.position !== 'fixed') continue;
        const box = el.getBoundingClientRect();
        if (box.top > innerHeight / 2 && box.width < innerWidth / 2) el.style.visibility = 'hidden';
      }
    });
    const path = `${OUT}/${site.slug}-${view.name}.jpg`;
    await page.screenshot({ path, type: 'jpeg', quality: 85 });
    console.log('saved', path);
    await page.close();
  }
}
await browser.close();
