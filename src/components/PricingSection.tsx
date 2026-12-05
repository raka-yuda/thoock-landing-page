import { PrimaryLink } from './PrimaryLink';
import { usePricingAvailability } from '../PricingAvailability';
import { useEffect, useState } from 'react';
import ArrowUpRightIcon from 'lucide-react/dist/esm/icons/arrow-up-right.mjs';
import { configuredPaymentOrigin, pricingEnabled, checkoutHref, formatIdr, parseCatalog, paymentOrigin, type CatalogProduct } from '../pricing';

type PricingState = { status: 'loading' | 'error' } | { status: 'ready'; products: CatalogProduct[] };
const tierActions = {
  trial: 'Try for free',
  weekly: 'Get weekly pass',
  monthly: 'Get monthly pass',
  lifetime: 'Get lifetime access',
};
const tierOrder = Object.keys(tierActions);

type Tier = keyof typeof tierActions;

function productTier({ id, license_terms: terms, pricing }: CatalogProduct): Tier | undefined {
  if (Object.hasOwn(tierActions, terms.entitlement)) return terms.entitlement as Tier;
  // Catalog operators can configure the entitlement on the original trial SKU.
  if (pricing.list_amount === 0 && terms.duration_days !== null &&
    (id === 'thoock-trial' || terms.eligibility_group === 'thoock-trial')) return 'trial';
}

function tierRank(product: CatalogProduct) {
  const tier = productTier(product);
  return tier ? tierOrder.indexOf(tier) : tierOrder.length;
}

function promoActive({ amount, list_amount, promo }: CatalogProduct['pricing']) {
  return amount < list_amount && promo !== null && promo.remaining !== 0 &&
    (promo.ends_at === null || Date.parse(promo.ends_at) > Date.now());
}

function Offer({ product, payment, localPage }: { product: CatalogProduct; payment: URL | null; localPage: boolean }) {
  const { license_terms: terms, pricing } = product;
  const kind = productTier(product);
  const trial = kind === 'trial';
  const lifetime = kind === 'lifetime';
  const launch = promoActive(pricing);
  const featured = lifetime && launch;
  const amount = launch ? pricing.amount : pricing.list_amount;
  const free = amount === 0;
  const checkout = payment && (launch || pricing.amount === pricing.list_amount) && (!product.simulated_payment || localPage) ? checkoutHref(product, payment) : null;
  const duration = terms.duration_days === null ? 'Permanent access' : `${terms.duration_days} days from ${terms.starts_on === 'first_activation' ? 'your first activation' : 'license issuance'}`;
  const action = product.simulated_payment ? 'Try test checkout' : kind ? tierActions[kind] : free ? 'Get free license' : 'Get access';
  return <article className={`pricing-offer${featured ? ' pricing-featured' : ''}`} data-product-id={product.id}>
    <div className="pricing-product">
      <h3>{product.name}</h3>
      {product.description.trim() && <p>{product.description}</p>}
    </div>
    <ul className="pricing-terms">
      <li><strong>{duration}</strong></li>
      <li>{terms.device_limit === 1 ? 'Activate on 1 device' : `Activate on up to ${terms.device_limit} devices`}</li>
      {trial && terms.claim_limit !== null && <li>{terms.claim_limit === 1 ? 'One claim' : `Up to ${terms.claim_limit} claims`} per email and installation</li>}
    </ul>
    <div className="pricing-purchase">
      <div className="pricing-amount">{free ? 'Free' : formatIdr(amount)}{launch && <del className="pricing-list-price">{formatIdr(pricing.list_amount)}</del>}</div>
      {launch && <span className="pricing-promo">Launch · {Math.round((1 - amount / pricing.list_amount) * 100)}% off</span>}
      {featured && <p className="pricing-payment-note">Launch price limited to 20 purchases.</p>}
      {!free && amount === pricing.amount && pricing.display_usd && <p className="pricing-payment-note">About {pricing.display_usd} USD. Checkout charges IDR.</p>}
    </div>
    <div className="pricing-card-footer">
      {checkout ? <PrimaryLink className="pricing-buy" href={checkout} data-umami-event={trial ? 'trial-start' : 'checkout-start'} data-umami-event-product={product.id}>{action}<ArrowUpRightIcon size={16} /></PrimaryLink> : <span className="pricing-unavailable">{product.simulated_payment ? 'Test checkout is unavailable here' : trial ? 'Trial is temporarily unavailable' : 'Checkout is not available yet'}</span>}
    </div>
  </article>;
}

export default function PricingSection() {
  const [state, setState] = useState<PricingState>({ status: 'loading' });
  const { visible, setVisible } = usePricingAvailability();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!pricingEnabled) return;
    const payment = paymentOrigin(configuredPaymentOrigin, window.location.href);
    if (!payment) { setVisible(false); return; }
    const controller = new AbortController();
    setState({ status: 'loading' });
    const timeout = window.setTimeout(() => { setState({ status: 'error' }); controller.abort(); }, 8000);
    fetch(new URL('/api/pricing', payment), { cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error(`Pricing request failed: ${response.status}`);
        return parseCatalog(await response.json());
      })
      .then(products => { if (!controller.signal.aborted) { setState({ status: 'ready', products });  } })
      .catch(() => { if (!controller.signal.aborted) setState({ status: 'error' }); })
      .finally(() => window.clearTimeout(timeout));
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [attempt, setVisible]);
  const payment = typeof window === 'undefined' ? null : paymentOrigin(configuredPaymentOrigin, window.location.href);
  const localPage = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
  const products = state.status === 'ready' ? state.products : [];
  useEffect(() => {
    if (state.status !== 'ready') return;
    const expiries = state.products.filter(product => promoActive(product.pricing))
      .flatMap(({ pricing }) => pricing.promo?.ends_at ? [Date.parse(pricing.promo.ends_at)] : []);
    if (!expiries.length) return;
    const timer = window.setTimeout(() => {
      setState({ status: 'loading' });
      setAttempt(value => value + 1);
    },
      Math.min(2_147_483_647, Math.max(0, Math.min(...expiries) - Date.now())));
    return () => window.clearTimeout(timer);
  }, [state]);
  const ordered = [...products].sort((a, b) => tierRank(a) - tierRank(b));
  if (!visible) return null;
  return <section className="section pricing-section container" id="pricing" aria-labelledby="pricing-title">
    <div className="pricing-heading">
      <h2 id="pricing-title">Choose your access.</h2>
      <p>Research opportunities, review batches, and prepare stock submissions in one workspace.</p>
    </div>
    <div className="pricing-panel">
      <div className="pricing-offers" aria-live="polite" aria-busy={state.status === 'loading'}>
        {state.status === 'loading' && <div className="pricing-loading" role="status">
          <span className="sr-only">Checking current pricing</span>
          {tierOrder.map(tier => <div className="pricing-skeleton" key={tier} aria-hidden="true">
            <span className="pricing-placeholder pricing-placeholder-title" />
            <span className="pricing-placeholder pricing-placeholder-copy" />
            <span className="pricing-placeholder pricing-placeholder-price" />
            <span className="pricing-placeholder pricing-placeholder-button" />
          </div>)}
        </div>}
        {state.status === 'error' && <div className="pricing-message"><p>Couldn’t load current pricing.</p><button className="button" onClick={() => { setState({ status: 'loading' }); setAttempt(value => value + 1); }}>Retry pricing</button></div>}
        {state.status === 'ready' && (products.length ? ordered.map(product =>
          <Offer key={product.id} product={product} payment={payment} localPage={localPage} />) : <div className="pricing-message"><div><h3>No licenses available right now.</h3><p>Check back for available licenses. Existing license holders can still download the app.</p></div></div>)}
      </div>
      <div className="pricing-summary">
        <p><strong>Same features. Different durations. No subscriptions.</strong></p>
        <p>Bring your own AI provider keys. Provider charges and limits apply.</p>
      </div>
    </div>
  </section>;
}
