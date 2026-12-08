import { expect, test } from '@playwright/test';

for (const viewport of [{ width: 1440, height: 1000 }, { width: 375, height: 812 }]) {
  test(`the guides hub lays out collections and article rows at ${viewport.width}px`, async ({ browser }) => {
    const page = await browser.newPage({ viewport, javaScriptEnabled: false });
    try {
      await page.goto('http://127.0.0.1:4173/guides/');
      const collections = page.getByRole('navigation', { name: 'Guide collections' });
      await expect(collections).toHaveCSS('display', 'grid');

      const cards = await collections.getByRole('link').all();
      expect(cards.length).toBeGreaterThanOrEqual(2);
      const first = (await cards[0].boundingBox())!;
      const second = (await cards[1].boundingBox())!;
      if (viewport.width < 640) {
        expect(second.x).toBe(first.x);
        expect(second.y).toBeGreaterThan(first.y + first.height);
      } else {
        expect(second.x).toBeGreaterThan(first.x + first.width);
        expect(second.y).toBe(first.y);
      }

      const featured = page.getByRole('region', { name: 'Start here' });
      await expect(featured.getByRole('list')).toHaveCSS('list-style-type', 'none');
      await expect(featured.getByRole('heading')).toHaveCSS('font-size', '24px');
      await expect(page.getByRole('heading', { name: 'Still need help?' })).toHaveCSS('font-size', '24px');
    } finally {
      await page.close();
    }
  });
}

test('article contents and cross-collection related links work without JavaScript', async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, reducedMotion: 'reduce' });
  try {
    const url = 'http://127.0.0.1:4173/guides/prepare-for-submission/export-package/';
    await page.goto(url);
    const contents = page.getByRole('navigation', { name: 'On this page' });
    const section = contents.getByRole('link', { name: 'Save and use the package' });
    await expect(section).toHaveAttribute('href', '#guide-save-and-use-the-package');
    await section.click();
    await expect(page).toHaveURL(url + '#guide-save-and-use-the-package');
    await expect(page.locator('h2:target')).toHaveText('Save and use the package');

    const related = page.getByRole('region', { name: 'Related guides' });
    await related.getByRole('link', { name: /Approve reviewed files in bulk/ }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Approve reviewed files in bulk');
  } finally {
    await page.close();
  }
});

test('Guide search opens a focused dialog and supports keyboard navigation', async ({ page }) => {
  await page.goto('http://127.0.0.1:4173/guides/');
  const trigger = page.getByRole('button', { name: 'Search guides' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Search guides' });
  const query = dialog.getByRole('searchbox');
  await expect(query).toBeFocused();
  await query.fill('save and use the package');
  const result = dialog.getByRole('link', { name: /Prepare an export package/ });
  await expect(result).toBeVisible();
  await query.press('ArrowDown');
  await expect(result).toBeFocused();
  await result.press('ArrowUp');
  await expect(query).toBeFocused();
  await query.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  await trigger.press('Enter');
  await expect(query).toHaveValue('');
  await query.fill('save and use the package');
  await query.press('Enter');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Prepare an export package');
});

test('guide contents follows the current section while scrolling', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('http://127.0.0.1:4173/guides/review-and-metadata/refine-images/');
  const contents = page.getByRole('navigation', { name: 'On this page' });
  const second = contents.getByRole('link', { name: 'Remove a background' });
  const first = contents.getByRole('link', { name: 'Adjust or crop an image' });
  await second.click();
  await expect(second).toHaveAttribute('aria-current', 'location');

  await page.getByRole('heading', { name: 'Adjust or crop an image' }).evaluate(heading => {
    heading.scrollIntoView({ behavior: 'instant' });
  });
  await expect(first).toHaveAttribute('aria-current', 'location');
  await expect(second).not.toHaveAttribute('aria-current');
});
