// To regenerate: in a scratch folder run `npm i opentype.js@1.3.4 @fontsource/jetbrains-mono@5.1.1`, copy this
// file and icons.mjs there, run `node gen.mjs` then `node icons.mjs`, copy favicon.svg and logo.svg into public/,
// and paste the paths from wordmark.json into src/components/Logo.astro.
// Outlines the "Typed & tested" logo (brand Direction 7) from JetBrains Mono Bold, so the site needs
// no extra font for it. Geometry from Hybrid.dc.html: letter-spacing -0.03em; tick box 0.66em x 0.56em,
// 0.08em after the text (0.06em in the "i" mark), bottom on the baseline; tick path M7 30 L25 47 L60 8
// in a 66x56 box.
import opentype from 'opentype.js';
import { readFileSync, writeFileSync } from 'node:fs';

const buf = readFileSync('node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-700-normal.woff');
const font = opentype.parse(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const EM = 1000;
const scale = EM / font.unitsPerEm;
const round = (d) => d.replace(/-?\d+\.\d+/g, (n) => String(Math.round(Number(n) * 10) / 10));

// Letters laid out on baseline y=0 (SVG y down), each advanced by its width minus 0.03em.
const lay = (text, spacing) => {
  let x = 0;
  const parts = [];
  for (const ch of text) {
    const g = font.charToGlyph(ch);
    parts.push(g.getPath(x, 0, EM).toPathData(1));
    x += g.advanceWidth * scale + spacing * EM;
  }
  return { d: round(parts.join('')), width: x };
};
const bbox = (text, spacing) => {
  let x = 0;
  let b = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity };
  for (const ch of text) {
    const g = font.charToGlyph(ch);
    const bb = g.getPath(x, 0, EM).getBoundingBox();
    b = { x1: Math.min(b.x1, bb.x1), y1: Math.min(b.y1, bb.y1), x2: Math.max(b.x2, bb.x2), y2: Math.max(b.y2, bb.y2) };
    x += g.advanceWidth * scale + spacing * EM;
  }
  return b;
};
// The tick, as a path in em units, with its box's bottom-left at (x, 0).
const tick = (x) => {
  const w = 660, h = 560, k = w / 66;
  const P = (px, py) => `${Math.round(x + px * k)} ${Math.round(-h + py * k)}`;
  return `M${P(7, 30)}L${P(25, 47)}L${P(60, 8)}`;
};

/* Wordmark: "iyoha" + tick */
const word = lay('iyoha', -0.03);
const wb = bbox('iyoha', -0.03);
const tickX = word.width + 0.08 * EM;
const stroke = 120; // ~11-13 of 66 in the board, scaled to em
const pad = stroke / 2 + 10;
const vb = {
  x: Math.floor(wb.x1 - 10),
  y: Math.floor(Math.min(wb.y1, -560) - pad),
  w: 0,
  h: 0,
};
vb.w = Math.ceil(tickX + 660 + pad - vb.x);
vb.h = Math.ceil(wb.y2 + 10 - vb.y);
const wordmark = { viewBox: `${vb.x} ${vb.y} ${vb.w} ${vb.h}`, letters: word.d, tick: tick(tickX), stroke, baseline: -vb.y, height: vb.h, width: vb.w };
writeFileSync('wordmark.json', JSON.stringify(wordmark, null, 2));

// Standalone logo file (brand colours: forest letters, pass-green tick).
writeFileSync(
  'logo.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${wordmark.viewBox}" role="img" aria-label="iyoha"><path d="${word.d}" fill="#13281E"/><path d="${wordmark.tick}" fill="none" stroke="#1D7A4B" stroke-width="${stroke}" stroke-linecap="round" stroke-linejoin="round"/></svg>\n`,
);

/* Mark: "i" + tick on a forest circle (favicon, app icons) */
const i = lay('i', 0);
const ib = bbox('i', 0);
const mTickX = font.charToGlyph('i').advanceWidth * scale + 0.06 * EM;
const mStroke = 140;
// Group bounds (letter + tick incl. stroke), then centre it in a 2000-unit circle at ~58% width.
const gx1 = ib.x1, gx2 = mTickX + 660 + mStroke / 2;
const gy1 = Math.min(ib.y1, -560 - mStroke / 2), gy2 = Math.max(ib.y2, mStroke / 2);
const S = 2000;
const fit = (S * 0.7) / (gx2 - gx1);
const tx = S / 2 - ((gx1 + gx2) / 2) * fit;
const ty = S / 2 - ((gy1 + gy2) / 2) * fit;
const markInner = (bg, rounded) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}">${
  rounded ? `<circle cx="${S / 2}" cy="${S / 2}" r="${S / 2}" fill="${bg}"/>` : `<rect width="${S}" height="${S}" fill="${bg}"/>`
}<g transform="translate(${Math.round(tx)} ${Math.round(ty)}) scale(${fit.toFixed(4)})"><path d="${i.d}" fill="#FFFFFF"/><path d="${tick(mTickX)}" fill="none" stroke="#6FD39C" stroke-width="${mStroke}" stroke-linecap="round" stroke-linejoin="round"/></g></svg>\n`;
writeFileSync('favicon.svg', markInner('#13281E', true));
writeFileSync('icon-square.svg', markInner('#13281E', false));
console.log('wordmark', wordmark.viewBox, 'letters', word.d.length, 'chars');
