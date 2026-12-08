import { test, expect } from '@playwright/test';
import { createServer, type ViteDevServer } from 'vite';
import type { AddressInfo } from 'node:net';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const paymentOrigin = 'http://localhost:3000';
const product = {
  id: 'thoock-lifetime',
  name: 'Thoock Lifetime License',
  description: 'One-time purchase for the Thoock desktop app.',
  license_terms: { id: 'lifetime', name: 'Lifetime', entitlement: 'lifetime', duration_days: null, starts_on: 'issuance', device_limit: 2, offline_days: 30, claim_limit: null, eligibility_group: null },
  pricing: {
    amount: 50000,
    list_amount: 150000,
    discount: 100000,
    currency: 'IDR',
    display_usd: '$5.00',
    display_list_usd: '$15.00',
    promo: { id: '26ad776f-9f28-43bb-b310-4cb3469eaac9', code: 'EARLY20', name: 'Early access', ends_at: null, remaining: 20 },
  },
  checkout_available: true,
  simulated_payment: false,
  checkout_url: `${paymentOrigin}/?product=thoock-lifetime&promo=EARLY20`,
};
const trial = {
  ...product,
  id: 'thoock-trial',
  name: 'Thoock 7-day trial',
  description: 'Try Thoock for seven days from your first activation.',
  license_terms: { id: 'trial-7-days', name: '7-day trial', entitlement: 'trial', duration_days: 7, starts_on: 'first_activation', device_limit: 1, offline_days: 7, claim_limit: 1, eligibility_group: 'thoock-trial' },
  pricing: { amount: 0, list_amount: 0, currency: 'IDR', display_usd: null, promo: null },
  checkout_url: `${paymentOrigin}/?product=thoock-trial`,
};

let server: ViteDevServer;
let siteUrl: string;
let cacheDir: string;

test.beforeAll(async () => {
  process.env.VITE_PAYMENT_BASE_URL = paymentOrigin;
  // A second Vite server must not rewrite the main test server's optimized
  // dependency cache and trigger page reloads during unrelated browser tests.
  cacheDir = await mkdtemp(join(tmpdir(), 'thoock-pricing-vite-'));
  // Vite treats port 0 as its default 5173, already used by Playwright.
  server = await createServer({ cacheDir, server: { host: '127.0.0.1', port: 5174, strictPort: false } });
  await server.listen();
  siteUrl = `http://127.0.0.1:${(server.httpServer!.address() as AddressInfo).port}`;
});

test.afterAll(async () => {
  await server?.close();
  if (cacheDir) await rm(cacheDir, { recursive: true, force: true });
  delete process.env.VITE_PAYMENT_BASE_URL;
});

test('shows live catalog pricing and links the returned product ID to checkout', async ({ page }) => {
  await page.route(`${paymentOrigin}/api/pricing`, route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ products: [product] }) }));
  await page.goto(siteUrl);
  const card = page.locator('#pricing [data-product-id="thoock-lifetime"]');
  await expect(card).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Main navigation' });
  await expect(nav.getByRole('link')).toHaveText(['Workflow', 'Pricing', 'Guides']);
  await nav.getByRole('link', { name: 'Pricing', exact: true }).click();
  await expect(page).toHaveURL(/#pricing$/);
  await expect(card).toContainText('50.000');
  await expect(card).toContainText('150.000');
  await expect(card).toContainText('67% off');
  await expect(card).toContainText('Checkout charges IDR');
  await expect(card.getByRole('link', { name: 'Get lifetime access' })).toHaveAttribute('href', product.checkout_url);
  await expect(card.getByRole('link', { name: 'Get lifetime access' })).toHaveAttribute('data-umami-event-product', product.id);
});

test('never offers checkout when the service disables it or returns a mismatched product URL', async ({ page }) => {
  await page.route(`${paymentOrigin}/api/pricing`, route => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ products: [
    { ...product, id: 'unavailable', checkout_available: false, checkout_url: `${paymentOrigin}/?product=unavailable` },
    { ...product, id: 'other-license', checkout_url: `${paymentOrigin}/?product=wrong-license` },
  ] }) }));
  await page.goto(siteUrl);
  await expect(page.locator('#pricing [data-product-id]')).toHaveCount(2);
  await expect(page.locator('#pricing .pricing-buy')).toHaveCount(0);
  await expect(page.locator('#pricing .pricing-unavailable')).toHaveCount(2);
});

test('shows a retry state and recovers when the service returns', async ({ page }) => {
  let available = false;
  await page.route(`${paymentOrigin}/api/pricing`, route => available
    ? route.fulfill({ json: { products: [trial] } })
    : route.fulfill({ status: 503, json: {} }));
  await page.goto(siteUrl);
  const retry = page.getByRole('button', { name: 'Retry pricing' });
  await expect(retry).toBeVisible();
  await expect(page.locator('.pricing-offer')).toHaveCount(0);
  available = true;
  await retry.click();
  await expect(page.getByRole('link', { name: 'Try for free' })).toBeVisible();
});

test('accepts a zero-price trial alongside paid pricing and preserves separate checkout identities', async ({ page }) => {
  await page.route(`${paymentOrigin}/api/pricing`, route => route.fulfill({ json: { products: [product, trial] } }));
  await page.goto(siteUrl);
  await expect(page.locator('#pricing [data-product-id]').first()).toHaveAttribute('data-product-id', trial.id);
  await expect(page.locator('#pricing .primary-button__face')).toHaveCount(2);
  const card = page.locator(`[data-product-id="${trial.id}"]`);
  await expect(card).toContainText('Free');
  await expect(card).toContainText('7 days from your first activation');
  await expect(card).toContainText('Activate on 1 device');
  await expect(card).toContainText('One claim per email and installation');
  const start = card.getByRole('link', { name: 'Try for free' });
  await expect(start).toHaveAttribute('href', trial.checkout_url);
  await expect(start).toHaveAttribute('data-umami-event', 'trial-start');
  await expect(start).toHaveAttribute('data-umami-event-product', trial.id);
  await expect(page.locator('.hero-actions .primary')).toHaveAttribute('href', '#pricing');
  await expect(page.locator('.hero-actions .primary')).not.toHaveAttribute('download');
  await expect(page.locator('.hero-actions .text-link')).toHaveAttribute('href', '#tutorial');
  await expect(page.locator('#pricing')).toContainText('Research opportunities');
  await expect(page.locator('#pricing')).toContainText('Bring your own AI provider keys. Provider charges and limits apply.');
  for (const theme of ['light', 'dark']) {
    await page.emulateMedia({ colorScheme: theme as 'light' | 'dark' });
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await expect(start).toBeVisible();
    }
  }
});

test('reads trial terms from the API and does not hardcode duration or product ID', async ({ page }) => {
  const changed = { ...trial, id: 'trial-new', name: 'Extended trial', license_terms: { ...trial.license_terms, duration_days: 14, starts_on: 'issuance', device_limit: 2 }, checkout_url: `${paymentOrigin}/?product=trial-new` };
  await page.route(`${paymentOrigin}/api/pricing`, route => route.fulfill({ json: { products: [changed] } }));
  await page.goto(siteUrl);
  await expect(page.locator('#pricing')).toContainText('14 days from license issuance');
  await expect(page.locator('#pricing')).toContainText('Activate on up to 2 devices');
  await expect(page.getByRole('link', { name: 'Try for free' })).toHaveAttribute('href', changed.checkout_url);
});

test('a disabled or unsafe trial URL never becomes a claim link', async ({ page }) => {
  await page.route(`${paymentOrigin}/api/pricing`, route => route.fulfill({ json: { products: [
    { ...trial, checkout_available: false },
    { ...trial, id: 'external', checkout_url: 'https://other.example/?product=external' },
  ] } }));
  await page.goto(siteUrl);
  await expect(page.locator('#pricing .pricing-unavailable')).toHaveCount(2);
  await expect(page.locator('#pricing .pricing-buy')).toHaveCount(0);
});

test('negative prices are rejected rather than presented as free trials', async ({ page }) => {
  await page.route(`${paymentOrigin}/api/pricing`, route => route.fulfill({ json: { products: [{ ...trial, pricing: { ...trial.pricing, amount: -1 } }] } }));
  await page.goto(siteUrl);
  await expect(page.getByRole('button', { name: 'Retry pricing' })).toBeVisible();
  await expect(page.locator('#pricing .pricing-buy')).toHaveCount(0);
});

test('offers a retry if the service does not respond within eight seconds', async ({ page }) => {
  await page.clock.install();
  await page.route(`${paymentOrigin}/api/pricing`, () => {});
  await page.goto(siteUrl);
  await expect(page.locator('#root')).toHaveAttribute('data-hydrated', 'true');
  await page.clock.fastForward(8100);
  await expect(page.getByRole('button', { name: 'Retry pricing' })).toBeVisible();
});

test('orders the four tiers and only highlights an active Lifetime offer', async ({ page }) => {
  const weekly = {
    ...product, id: 'weekly-catalog-id', name: 'Weekly Pass',
    license_terms: { ...product.license_terms, entitlement: 'weekly', duration_days: 7 },
    pricing: { ...product.pricing, amount: 10000, list_amount: 20000, promo: { ...product.pricing.promo, remaining: null } },
    checkout_url: `${paymentOrigin}/?product=weekly-catalog-id&promo=LAUNCH`,
  };
  const monthly = {
    ...weekly, id: 'monthly-catalog-id', name: 'Monthly Pass', description: 'Catalog copy for ongoing batches.',
    license_terms: { ...weekly.license_terms, entitlement: 'monthly', duration_days: 30 },
    pricing: { ...weekly.pricing, amount: 30000, list_amount: 60000, promo: { ...weekly.pricing.promo, ends_at: '2000-01-01T00:00:00Z' } },
  };
  const lifetime = { ...product, pricing: { ...product.pricing, amount: 75000, list_amount: 300000 } };
  const configuredTrial = {
    ...trial,
    name: 'Thoock 3-day trial',
    license_terms: { ...trial.license_terms, id: 'three-days-trial', entitlement: 'custom-trial', duration_days: 3 },
  };
  await page.route(`${paymentOrigin}/api/pricing`, route => route.fulfill({ json: { products: [lifetime, monthly, weekly, configuredTrial] } }));
  await page.goto(siteUrl);
  await expect(page.locator('.pricing-offer h3')).toHaveText(['Thoock 3-day trial', 'Weekly Pass', 'Monthly Pass', 'Thoock Lifetime License']);
  const trialCard = page.locator('[data-product-id="thoock-trial"]');
  await expect(trialCard.getByRole('link', { name: 'Try for free' })).toHaveAttribute('href', trial.checkout_url);
  await expect(trialCard).toContainText('3 days from your first activation');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 900 });
  const weeklyCard = page.locator('[data-product-id="weekly-catalog-id"]');
  const trialBounds = (await trialCard.boundingBox())!;
  const weeklyBounds = (await weeklyCard.boundingBox())!;
  expect(trialBounds.width).toBeCloseTo(weeklyBounds.width, 0);
  expect(trialBounds.y).toBeCloseTo(weeklyBounds.y, 0);
  expect(trialBounds.x).toBeLessThan(weeklyBounds.x);
  await expect(page.locator('.pricing-featured')).toContainText('Launch price limited to 20 purchases.');
  await expect(page.locator('.pricing-featured')).toContainText('75% off');
  await expect(page.getByRole('link', { name: 'Get weekly pass' })).toHaveAttribute('href', weekly.checkout_url);
  const monthlyCard = page.locator('[data-product-id="monthly-catalog-id"]');
  await expect(monthlyCard).toContainText(monthly.description);
  await expect(monthlyCard.locator('.pricing-amount')).toContainText('60.000');
  await expect(monthlyCard.locator('.pricing-promo')).toHaveCount(0);
  await expect(page.locator('.pricing-offer')).toHaveCount(4);
  for (const width of [1440, 768, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.locator('.pricing-offers').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  }
});
