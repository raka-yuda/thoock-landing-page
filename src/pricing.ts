export const configuredPaymentOrigin = import.meta.env.VITE_PAYMENT_BASE_URL?.trim();
export const pricingEnabled = Boolean(configuredPaymentOrigin);

export type Promotion = {
  code: string;
  name: string;
  ends_at: string | null;
  remaining: number | null;
};

export type CatalogProduct = {
  id: string;
  name: string;
  description: string;
  license_terms: {
    id: string;
    name: string;
    entitlement: string;
    duration_days: number | null;
    starts_on: 'issuance' | 'first_activation';
    device_limit: number;
    offline_days: number;
    claim_limit: number | null;
    eligibility_group: string | null;
  };
  pricing: {
    amount: number;
    list_amount: number;
    currency: 'IDR';
    display_usd: string | null;
    promo: Promotion | null;
  };
  checkout_available: boolean;
  simulated_payment: boolean;
  checkout_url: string | null;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const positiveInteger = (value: unknown) => Number.isSafeInteger(value) && Number(value) > 0;

export function parseCatalog(value: unknown): CatalogProduct[] {
  if (!isRecord(value) || !Array.isArray(value.products)) throw new Error('Invalid pricing catalog');
  return value.products.map((item: unknown) => {
    if (!isRecord(item) || !isRecord(item.pricing)) throw new Error('Invalid product');
    const price = item.pricing;
    const promo = price.promo;
    const terms = item.license_terms;
    if (typeof item.id !== 'string' || !item.id || item.id.length > 80 ||
      typeof item.name !== 'string' || !item.name || typeof item.description !== 'string' ||
      !Number.isSafeInteger(price.amount) || Number(price.amount) < 0 ||
      !Number.isSafeInteger(price.list_amount) || Number(price.list_amount) < Number(price.amount) ||
      price.currency !== 'IDR' ||
      !isRecord(terms) || typeof terms.id !== 'string' || !terms.id ||
      typeof terms.name !== 'string' || typeof terms.entitlement !== 'string' ||
      (terms.duration_days !== null && !positiveInteger(terms.duration_days)) ||
      !['issuance', 'first_activation'].includes(String(terms.starts_on)) ||
      !positiveInteger(terms.device_limit) || !positiveInteger(terms.offline_days) || Number(terms.offline_days) > 365 ||
      (terms.claim_limit !== null && !positiveInteger(terms.claim_limit)) ||
      (terms.eligibility_group !== null && typeof terms.eligibility_group !== 'string') ||
      (price.display_usd !== null && typeof price.display_usd !== 'string') ||
      typeof item.checkout_available !== 'boolean' || typeof item.simulated_payment !== 'boolean' ||
      (item.checkout_url !== null && typeof item.checkout_url !== 'string') ||
      (promo !== null && (!isRecord(promo) || typeof promo.code !== 'string' || typeof promo.name !== 'string' ||
        (promo.ends_at !== null && typeof promo.ends_at !== 'string') ||
        (promo.remaining !== null && (!Number.isSafeInteger(promo.remaining) || Number(promo.remaining) < 0))))) {
      throw new Error('Invalid product');
    }
    return item as CatalogProduct;
  });
}

export function paymentOrigin(raw: string | undefined, pageUrl: string): URL | null {
  if (!raw) return null;
  try {
    const url = new URL(raw);
    const page = new URL(pageUrl);
    const localPage = ['localhost', '127.0.0.1'].includes(page.hostname);
    const localService = ['localhost', '127.0.0.1'].includes(url.hostname);
    if (url.protocol !== 'https:' && !(localPage && localService && url.protocol === 'http:')) return null;
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) return null;
    return url;
  } catch {
    return null;
  }
}

export function checkoutHref(product: CatalogProduct, payment: URL): string | null {
  if (!product.checkout_available || !product.checkout_url) return null;
  try {
    const url = new URL(product.checkout_url);
    if (url.origin !== payment.origin || url.searchParams.get('product') !== product.id || url.username || url.password || url.hash) return null;
    return url.href;
  } catch {
    return null;
  }
}

export const formatIdr = (amount: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(amount);
