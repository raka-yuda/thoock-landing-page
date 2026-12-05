import { test, expect } from '@playwright/test';

test('primary download buttons keep a stable target while their face and content move together', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect(page.locator('#root')).toHaveAttribute('data-hydrated', 'true');
  // Keep the long scroll to the download section from moving the button out
  // from under the pointer while this test measures its hover transform.
  await page.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; });
  const button = page.locator('.platform-download').first();
  await button.scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator('.download-panel').evaluate(el => el.getAnimations().length)).toBe(0);
  const alignment = () => button.evaluate(el => {
    const icon = el.querySelector('svg')!.getBoundingClientRect();
    const label = [...el.querySelector('.primary-button__face')!.childNodes].find(node => node.nodeType === Node.TEXT_NODE && node.textContent?.trim())!;
    const range = document.createRange();
    range.selectNode(label);
    const text = range.getBoundingClientRect();
    return (icon.y + icon.height / 2) - (text.y + text.height / 2);
  });
  const face = button.locator('.primary-button__face');
  const before = await alignment();
  const target = await button.boundingBox();
  await button.hover();
  await expect(button).not.toHaveAttribute('title');
  await expect(button).toHaveCSS('transform', 'none');
  await expect(face).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, -1.5)');
  expect(await button.boundingBox()).toEqual(target);
  expect(await alignment()).toBeCloseTo(before, 1);
  await expect(button.locator('svg')).toHaveCSS('transform', 'none');
  const box = await button.boundingBox();
  expect(box).not.toBeNull();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await expect(button).toHaveCSS('transform', 'none');
  await expect(face).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 1.5)');
  expect(await button.boundingBox()).toEqual(target);
  expect(await alignment()).toBeCloseTo(before, 1);
  // Release away from the link so this interaction check does not download an installer.
  await page.mouse.move(0, 0);
  await page.mouse.up();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await button.hover();
  await expect(button).toHaveCSS('transform', 'none');
  await expect(face).toHaveCSS('transform', 'none');
});


test('header and hero primary links share the approved face without changing icon controls', async ({ page }) => {
  await page.goto('/');
  for (const selector of ['.nav-download', '.hero-actions .primary', '.platform-download']) {
    const links = page.locator(selector);
    for (const link of await links.all()) {
      await expect(link.locator(':scope > .primary-button__face')).toHaveCount(1);
      await expect(link.locator('.primary-button__face')).toHaveCSS('background-image', 'linear-gradient(rgb(48, 56, 51) 0%, rgb(36, 43, 38) 42%, rgb(25, 31, 27) 100%)');
    }
  }
  await expect(page.locator('.theme-toggle .primary-button__face')).toHaveCount(0);
});
