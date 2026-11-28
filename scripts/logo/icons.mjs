import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire('C:/Users/iyoha/Documents/Claude/daniel-iyoha-portfolio/package.json');
const { chromium } = require('playwright');
const pub = 'C:/Users/iyoha/Documents/Claude/daniel-iyoha-portfolio/public/';
const sq = readFileSync('icon-square.svg', 'utf8');
const b = await chromium.launch({ channel: 'chrome' });
for (const [name, size] of [['apple-touch-icon.png', 180], ['icon-192.png', 192], ['icon-512.png', 512]]) {
  const p = await b.newPage({ viewport: { width: size, height: size } });
  await p.setContent(`<body style="margin:0">${sq.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body>`);
  await p.screenshot({ path: pub + name, omitBackground: false });
  await p.close();
}
await b.close();
console.log('icons written');
