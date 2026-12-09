import { mkdir, readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const publicDir = new URL('../public/', import.meta.url);
const output = new URL('social/', publicDir);
const cards = [
  { name: 'home', title: 'Your microstock<br>workflow, in one place', screenshot: 'v1-review-queue.webp' },
  { name: 'guides', title: 'Thoock Guides', screenshot: 'guide-image-metadata.webp' },
  { name: 'changelog', title: 'What’s new in Thoock', screenshot: 'v1-editor.webp' },
  { name: 'brand', title: 'Thoock' },
];

async function dataUrl(path, type) {
  const data = await readFile(new URL(path, publicDir));
  return `data:${type};base64,${data.toString('base64')}`;
}

const [logo, font] = await Promise.all([
  dataUrl('thoock-icon.svg', 'image/svg+xml'),
  dataUrl('fonts/geist-latin-variable.woff2', 'font/woff2'),
]);
await mkdir(output, { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const card of cards) {
    const screenshot = card.screenshot && await dataUrl(`screenshots/${card.screenshot}`, 'image/webp');
    const mark = `<img class="mark" src="${logo}" alt="">`;
    await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><style>
      @font-face { font-family: Geist; src: url(${font}); font-weight: 100 900; }
      * { box-sizing: border-box; }
      body { margin: 0; font-family: Geist, sans-serif; }
      main {
        --paper: #f4f8f5;
        --ink: #17231c;
        --line: #cadbd1;
        width: 1200px;
        height: 630px;
        overflow: hidden;
        padding-top: 45px;
        text-align: center;
        background: var(--paper);
        color: var(--ink);
      }
      header { display: inline-flex; align-items: center; gap: 9px; font-size: 29px; font-weight: 680; letter-spacing: -.05em; }
      .mark { width: 47px; height: 47px; }
      h1 { margin: 20px 0 34px; font-size: 76px; font-weight: 660; line-height: .99; letter-spacing: -.068em; }
      .home h1, .changelog h1 { font-size: 65px; }
      .guides { --paper: #e6f5ee; }
      .changelog { --paper: #17231c; --ink: #f4f8f5; --line: #50665a; }
      .screen {
        display: block;
        width: 840px;
        height: 420px;
        margin: auto;
        object-fit: cover;
        object-position: center top;
        border-radius: 19px 19px 0 0;
        box-shadow: 0 0 0 1px var(--line), 0 16px 62px #17231c38;
        background: #fcfefd;
      }
      .brand { display: grid; place-content: center; padding: 0; }
      .brand h1 { display: flex; align-items: center; gap: 19px; margin: 0; font-size: 122px; }
      .brand .mark { width: 120px; height: 120px; }
    </style><main class="${card.name}">${screenshot
      ? `<header>${mark}${card.name === 'home' ? 'Thoock' : ''}</header><h1>${card.title}</h1><img class="screen" src="${screenshot}" alt="">`
      : `<h1>${mark}${card.title}</h1>`}</main></html>`);
    await page.evaluate(() => document.fonts.ready);
    const image = await page.screenshot();
    await sharp(image).jpeg({ quality: 88, mozjpeg: true }).toFile(new URL(`${card.name}-v1.jpg`, output).pathname);
  }
} finally {
  await browser.close();
}
