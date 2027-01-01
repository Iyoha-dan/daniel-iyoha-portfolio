// Films the short scenes on the homepage's project cards and the Work page from the real sites, then saves each as a
// small clip (.mp4) plus its last moment as a picture (.jpg) in src/assets/cards.
//
//   node scripts/film-cards.mjs <scene>     (the scenes are the names in SCENES, below: a project's `shots` name, plus -phone)
//
// The sites are slowed down while filming, so every frame is a real one, and played back at full speed.
// Òjò draws its storm on request: its dev server must be running (port 4471). Needs ffmpeg.
import { chromium } from 'playwright';
import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const name = process.argv[2];
const ELLA = 'header,.fab,#nl-badge-frame{visibility:hidden!important}';
const SCENES = {
  // crop = the part of the page to film; out = clip size; crf = higher is smaller
  wimika: { view: [1440, 900], scale: 1.5, crop: [40, 120, 1376, 750], out: '1376:750', secs: 1.6, slow: 0.05, crf: 23 },
  'wimika-phone': { view: [1440, 900], scale: 2, crop: [735, 116, 620, 744], out: '800:960', secs: 1.9, slow: 0.05, crf: 23 },
  drewsvisualz: { view: [1000, 788], scale: 1.2, crop: [0, 0, 1000, 788], out: '1000:788', secs: 4.4, slow: 0.09, crf: 26 },
  'drewsvisualz-phone': { view: [390, 446], scale: 2, crop: [0, 0, 390, 446], out: '780:892', secs: 4.4, slow: 0.09, crf: 26 },
  'ojo-perfume': { view: [800, 640], scale: 1.5, out: '720:568', secs: 4.6, crf: 29 },
  // The rest are pages filmed while they scroll (scroll: from and to, as a share of the page) or while something is pressed.
  ellanielos: { url: 'https://ellanielos.com.ng/see-it-stitched/', press: true, view: [1000, 788], scale: 1.2, out: '1000:788', secs: 2.8, slow: 0.15, crf: 26, hide: ELLA },
  'ellanielos-phone': { url: 'https://ellanielos.com.ng/see-it-stitched/', press: true, view: [390, 446], scale: 2, out: '780:892', secs: 2.8, slow: 0.15, crf: 26, hide: ELLA },
  chidinma: { url: 'https://dinmajj.github.io/', scroll: [0, 0.257], view: [1000, 788], scale: 1.2, out: '1000:788', secs: 4.2, slow: 0.15, crf: 31 },
  'chidinma-phone': { url: 'https://dinmajj.github.io/', scroll: [0, 0.143], view: [390, 446], scale: 2, out: '780:892', secs: 4.2, slow: 0.15, crf: 31 },
  // The 3D sites without their text, which would be too small to read here.
  'tan-solar': { url: 'https://tan-solar-lagos.web.app/', ready: 'window.__tan?.ready', scroll: [0.6, 0.735], view: [1000, 788], scale: 1.2, out: '1000:788', secs: 4.8, slow: 0.12, crf: 28, hide: '.top,.spark,.flight .pin>:not(canvas){visibility:hidden!important}' },
  'lagos-in-3d': { url: 'https://owa-lagos-3d.web.app/', ready: 'window.__owa?.ready', scroll: [0.2, 0.46], view: [1000, 788], scale: 1.2, out: '1000:788', secs: 4.8, slow: 0.12, crf: 28, hide: 'main,.site-head,.live-card{visibility:hidden!important}' },
  // Chew: a booking, tapped through on the live page (steps: when, and what gets pressed).
  'chew-dental': { url: 'https://chew-dental.web.app/', book: 1, view: [1440, 900], scale: 1.2, crop: [500, 14, 946, 872], out: '1000:922', secs: 4.9, slow: 0.12, crf: 25, hide: 'header{visibility:hidden!important}' },
  'chew-dental-phone': { url: 'https://chew-dental.web.app/', book: 1, view: [390, 844], scale: 2, crop: [0, 186, 390, 596], out: '780:1192', secs: 4.9, slow: 0.12, crf: 26, hide: 'header{visibility:hidden!important}' },
  'supercar-teardown': { url: 'https://supercar-teardown.web.app/?still', ready: "document.querySelector('#view.ready')", scroll: [0.965, 0.875], view: [1000, 788], scale: 1.2, out: '1000:788', secs: 4.2, slow: 0.12, crf: 27, hide: 'body *:not(main):not(canvas):not(:has(canvas)){visibility:hidden!important}' },
};
const s = SCENES[name];
if (!s) throw new Error(`Pick one of: ${Object.keys(SCENES).join(', ')}`);
const dir = mkdtempSync(join(tmpdir(), 'cards-'));
const file = (i) => join(dir, `${String(i).padStart(4, '0')}.jpg`);

const browser = await chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--use-angle=d3d11', '--force_high_performance_gpu'] });
const context = await browser.newContext({ viewport: { width: s.view[0], height: s.view[1] }, deviceScaleFactor: name === 'ojo-perfume' ? 1 : s.scale });
const page = await context.newPage();
const input = name === 'ojo-perfume' ? await storm() : await site();
await browser.close();

const out = `src/assets/cards/card-${name}`;
execFileSync('ffmpeg', ['-v', 'error', '-y', ...input.args, '-vf', `format=gbrp,fps=30,scale=${s.out}:flags=lanczos,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`, '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', 'slow', '-crf', String(s.crf), '-movflags', '+faststart', '-an', `${out}.mp4`]);
await sharp(input.last).jpeg({ quality: 90, mozjpeg: true }).toFile(`${out}.jpg`);
console.log(`${out}: ${input.frames} frames`);

/** Every site but Òjò, filmed as a page. */
async function site() {
  const cdp = await context.newCDPSession(page);
  await cdp.send('Animation.enable');
  // The page's own clock (timers, animation frames) runs at the filming speed too.
  await page.addInitScript(() => {
    const now = performance.now.bind(performance), raf = requestAnimationFrame.bind(window), later = setTimeout.bind(window);
    let base = now(), shown = base, rate = 1;
    window.__rate = (r) => { const n = now(); shown += (n - base) * rate; base = n; rate = r; };
    performance.now = () => shown + (now() - base) * rate;
    window.requestAnimationFrame = (f) => raf(() => f(performance.now()));
    window.setTimeout = (f, ms, ...a) => later(f, (ms || 0) / rate, ...a);
  });
  const slowDown = () => Promise.all([page.evaluate((k) => window.__rate(k), s.slow), cdp.send('Animation.setPlaybackRate', { playbackRate: s.slow })]);
  let during = async () => {};
  if (s.url) {
    await page.goto(s.url);
    if (s.ready) {
      await page.mouse.move(300, 300); // some 3D waits for the first sign of a visitor
      await page.waitForFunction(s.ready, null, { timeout: 60_000 });
    }
    if (s.hide) await page.addStyleTag({ content: s.hide });
    const go = (share) => page.evaluate((k) => scrollTo({ top: k * (document.scrollingElement.scrollHeight - innerHeight), behavior: 'instant' }), share);
    if (s.scroll) await go(s.scroll[0]);
    if (s.press) await page.evaluate(() => scrollTo({ top: document.querySelector('.hoop').getBoundingClientRect().top + scrollY - Math.max(12, (innerHeight - document.querySelector('.hoop').getBoundingClientRect().height) / 2), behavior: 'instant' }));
    await page.waitForTimeout(3500);
    await slowDown();
    let pressed = false, next = 0;
    const steps = [[450, () => pick(1)], [1500, () => document.querySelectorAll('.opt button')[2].click()], [2400, () => document.querySelectorAll('.opt button')[0].click()], [3200, () => document.querySelector('[data-done]').click()]];
    during = async (t) => {
      if (s.book) {
        if (steps[next] && t > steps[next][0]) await page.evaluate(steps[next++][1]);
      } else if (s.scroll) {
        // Hold a moment, move, and settle on the last picture.
        const u = Math.min(1, Math.max(0, (t / (s.secs * 1000) - 0.06) / 0.8));
        await go(s.scroll[0] + (s.scroll[1] - s.scroll[0]) * u * u * (3 - 2 * u));
      } else if (!pressed && t > 250) {
        pressed = true;
        await page.locator('input[type=radio]').nth(1).dispatchEvent('click');
      }
    };
  } else   if (name.startsWith('drewsvisualz')) {
    await page.addInitScript((k) => window.__rate(k), s.slow);
    await cdp.send('Animation.setPlaybackRate', { playbackRate: s.slow });
    await page.goto('https://drewsvisualz.web.app/', { waitUntil: 'commit' });
    await page.addStyleTag({ content: '#intro-skip{opacity:0!important}' });
    await page.waitForSelector('svg');
  } else {
    await page.goto('https://wimika.ng/');
    // No seasonal decorations or chat button, a caption that keeps its height, and a dot that shows the tap.
    await page.addStyleTag({ content: `.festive-only,[aria-label="Open MoneyGuard Help"]{display:none!important}
      .demo__caption{height:52px!important;overflow:hidden;visibility:hidden}
      .phone{transform-origin:50% 100%;transition:transform 700ms cubic-bezier(.77,0,.175,1)} .phone.near{transform:scale(1.6)}
      .tap{position:absolute;z-index:99;width:44px;height:44px;margin:-22px;border-radius:50%;background:rgba(255,255,255,.55);box-shadow:0 0 0 2px rgba(21,21,19,.35);transform:scale(1.5);opacity:0;pointer-events:none;transition:transform 160ms ease-out,opacity 160ms ease-out}
      .tap.on{transform:none;opacity:1}` });
    await page.waitForTimeout(2500);
    const send = page.getByRole('button', { name: /Send/ }).first();
    const b = await send.boundingBox();
    await page.evaluate(([x, y]) => { const e = document.createElement('i'); e.className = 'tap'; e.style.left = `${x}px`; e.style.top = `${y}px`; document.body.append(e); }, [b.x + b.width * 0.42, b.y + b.height * 0.55]);
    await slowDown();
    const tap = (on) => page.evaluate((o) => document.querySelector('.tap').classList.toggle('on', o), on);
    let step = 0;
    during = async (t) => {
      if (step === 0 && t > 30) { step = 1; await tap(true); }
      if (step === 1 && t > 230) { step = 2; await tap(false); await send.dispatchEvent('click'); if (name === 'wimika-phone') await page.evaluate(() => document.querySelector('.phone').classList.add('near')); } // on a phone, move in on the warning
    };
  }
  const [x, y, width, height] = s.crop ?? [0, 0, ...s.view];
  const began = Date.now(), at = () => (Date.now() - began) * s.slow, times = [];
  while (at() < s.secs * 1000) {
    const t = at();
    await during(t);
    await page.screenshot({ path: file(times.length), type: 'jpeg', quality: 94, clip: { x, y, width, height } });
    times.push(t);
  }
  const list = times.map((t, i) => `file '${String(i).padStart(4, '0')}.jpg'\nduration ${(((times[i + 1] ?? s.secs * 1000) - t) / 1000).toFixed(4)}`);
  writeFileSync(join(dir, 'list.txt'), `${list.join('\n')}\nfile '${String(times.length - 1).padStart(4, '0')}.jpg'\n`);
  return { args: ['-f', 'concat', '-i', join(dir, 'list.txt')], last: file(times.length - 1), frames: times.length };
}

/** Òjò: its own storm code, drawn at chosen moments, from dry ground to the first rain. */
async function storm() {
  await page.route('**/blank-stage', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body style="margin:0"><canvas style="width:800px;height:630px;display:block"></canvas>' }));
  await page.goto('http://localhost:4471/blank-stage');
  await page.evaluate(async (scale) => {
    const { createStorm } = await import('/src/scripts/storm.ts');
    const canvas = document.querySelector('canvas'), show = await createStorm(canvas);
    window.shot = (p, t) => { show.draw(p, t, scale, 2, false); return canvas.toDataURL('image/jpeg', 0.94); };
    for (let i = 0; i < 8; i++) window.shot(0, i / 30);
  }, s.scale);
  const n = Math.round(s.secs * 30);
  for (let i = 0; i <= n; i++) {
    const u = Math.min(1, Math.max(0, (i / n - 0.1) / 0.8));
    const data = await page.evaluate(([p, t]) => window.shot(p, t), [0.55 * u * u * (3 - 2 * u), i / 30]);
    writeFileSync(file(i), Buffer.from(data.split(',')[1], 'base64'));
  }
  return { args: ['-framerate', '30', '-i', join(dir, '%04d.jpg')], last: file(n), frames: n + 1 };
}
