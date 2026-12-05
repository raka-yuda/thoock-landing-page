import { test, expect } from '@playwright/test';

test('tutorial loads YouTube only after Play and offers a direct watch link', async ({ page }) => {
  const videoId = 'tUZWcQ-UvGQ';
  const embedUrl = `https://www.youtube-nocookie.com/embed/${videoId}`;
  const mediaRequests: string[] = [];
  page.on('request', request => {
    if (request.url().startsWith(embedUrl) || request.url().endsWith('.mp4')) {
      mediaRequests.push(request.url());
    }
  });
  await page.route(`${embedUrl}**`, route => route.fulfill({ body: '<title>Tutorial embed fixture</title>' }));
  await page.setViewportSize({ width:390, height:844 });
  await page.goto('http://127.0.0.1:4173/');

  const tutorial = page.locator('#tutorial');
  const play = tutorial.getByRole('button', { name:'Play the Thoock tutorial' });
  await play.scrollIntoViewIfNeeded();
  await expect(tutorial.locator('iframe')).toHaveCount(0);
  await expect(tutorial.getByRole('link', { name:'Watch on YouTube' })).toHaveAttribute('href', `https://www.youtube.com/watch?v=${videoId}`);
  expect(mediaRequests).toEqual([]);

  const embedRequest = page.waitForRequest(request => request.url().startsWith(embedUrl));
  await play.focus();
  await play.press('Enter');
  const url = new URL((await embedRequest).url());
  expect(url.searchParams.get('controls')).toBe('0');
  expect(url.searchParams.get('playsinline')).toBe('1');
  const player = tutorial.locator('iframe');
  await expect(player).toHaveAttribute('title', 'Thoock desktop workflow tutorial');
  expect(await tutorial.evaluate(section => section.scrollWidth <= section.clientWidth)).toBe(true);
});
