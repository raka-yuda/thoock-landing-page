import { test, expect, type Page } from '@playwright/test';

const production = 'http://127.0.0.1:4173';
const trackerUrl = 'https://tracking.example/script.js';
const tracker = `
window.__downloadEvents = [];
window.umami = { track: (name, data) => { window.__downloadEvents.push({ name, data }); return Promise.resolve(); } };
document.addEventListener('click', event => {
  const link = event.target.closest?.('a[data-umami-event]');
  if (!link) return;
  const data = {};
  for (const attribute of link.attributes) {
    if (attribute.name.startsWith('data-umami-event-')) data[attribute.name.slice(17)] = attribute.value;
  }
  window.umami.track(link.getAttribute('data-umami-event'), data);
}, true);`;

async function instrument(page: Page) {
  await page.route(`${production}/**`, async route => {
    if (route.request().resourceType() !== 'document') return route.continue();
    const response = await route.fetch();
    const html = (await response.text()).replace(/<script\b(?=[^>]*\bdata-website-id)[^>]*>[\s\S]*?<\/script>/g, '');
    await route.fulfill({ response, body: html.replace('</head>', `<script async src="${trackerUrl}" data-website-id="test"></script></head>`) });
  });
  await page.route('**/downloads/**', route => route.fulfill({ contentType: 'application/octet-stream', body: 'test-installer' }));
}
const events = (page: Page) => page.evaluate(() => (window as unknown as { __downloadEvents: { name: string; data: Record<string, string> }[] }).__downloadEvents);

test('each homepage and archived changelog installer click is counted exactly once', async ({ page }) => {
  await instrument(page);
  await page.route(trackerUrl, route => route.fulfill({ contentType: 'application/javascript', body: tracker }));
  for (const path of ['/', '/changelog/']) {
    await page.goto(`${production}${path}`);
    await page.waitForFunction(() => Boolean((window as unknown as { umami?: unknown }).umami));
    const links = page.locator('a[data-umami-event="desktop-download"]');
    const count = await links.count();
    for (let index = 0; index < count; index++) {
      const link = links.nth(index);
      const download = page.waitForEvent('download');
      await link.click();
      await download;
      await expect.poll(async () => (await events(page)).length).toBe(index + 1);
      const entry = (await events(page))[index];
      expect(entry.name).toBe('desktop-download');
      expect(entry.data.file).toBe(await link.getAttribute('download'));
      expect(entry.data.source).toBe(path === '/' ? 'downloads' : 'changelog');
    }
  }
});

test('a click before the tracker loads is queued once without blocking its download', async ({ page }) => {
  await instrument(page);
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route(trackerUrl, async route => { await gate; await route.fulfill({ contentType: 'application/javascript', body: tracker }); });
  await page.goto(production, { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#root')).toHaveAttribute('data-hydrated', 'true');
  const link = page.locator('#download a[data-umami-event="desktop-download"]').first();
  const download = page.waitForEvent('download');
  await link.click();
  await download;
  release();
  await expect.poll(async () => (await events(page))?.length).toBe(1);
  expect((await events(page))[0].data.file).toBe(await link.getAttribute('download'));
});

test('middle clicks and untagged installer links are covered; section navigation is excluded', async ({ page }) => {
  await instrument(page);
  await page.route(trackerUrl, route => route.fulfill({ contentType: 'application/javascript', body: tracker }));
  await page.goto(production);
  await expect(page.locator('#root')).toHaveAttribute('data-hydrated', 'true');
  const link = page.locator('#download a[data-umami-event="desktop-download"]').first();
  await link.dispatchEvent('auxclick', { button: 1 });
  await expect.poll(async () => (await events(page)).length).toBe(1);
  await link.evaluate(element => { element.removeAttribute('data-umami-event'); });
  const download = page.waitForEvent('download');
  await link.click();
  await download;
  await expect.poll(async () => (await events(page)).length).toBe(2);
  await page.locator('.nav-download').click();
  expect((await events(page)).length).toBe(2);
});

test('an unavailable tracker never blocks installer delivery', async ({ page }) => {
  await instrument(page);
  await page.route(trackerUrl, route => route.abort());
  await page.goto(production);
  const download = page.waitForEvent('download');
  await page.locator('#download a[data-umami-event="desktop-download"]').first().click();
  await download;
});
