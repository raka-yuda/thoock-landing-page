import { usePricingAvailability } from '../PricingAvailability';
import { useEffect, useState } from 'react';
import ArrowUpRightIcon from 'lucide-react/dist/esm/icons/arrow-up-right.mjs';
import CheckIcon from 'lucide-react/dist/esm/icons/check.mjs';
import SearchIcon from 'lucide-react/dist/esm/icons/search.mjs';
import BookIcon from 'lucide-react/dist/esm/icons/book-open.mjs';
import ImagesIcon from 'lucide-react/dist/esm/icons/images.mjs';
import ScanIcon from 'lucide-react/dist/esm/icons/scan-eye.mjs';
import FileIcon from 'lucide-react/dist/esm/icons/file-spreadsheet.mjs';
import FolderIcon from 'lucide-react/dist/esm/icons/folder.mjs';
import { configuredPaymentOrigin, pricingEnabled, checkoutHref, formatIdr, parseCatalog, paymentOrigin, type CatalogProduct } from '../pricing';

type PricingState = { status: 'loading' } | { status: 'ready'; products: CatalogProduct[] };
const strengths = [
  { icon: SearchIcon, title: 'Find a direction', copy: 'Research opportunities and keep promising topics close to the work.' },
  { icon: BookIcon, title: 'Give each batch a brief', copy: 'Turn ideas into commercial briefs before you start creating.' },
  { icon: ImagesIcon, title: 'Create or bring your own', copy: 'Generate image candidates or import your existing images and videos.' },
  { icon: ScanIcon, title: 'Review before you submit', copy: 'Inspect quality, make decisions, and refine titles and keywords together.' },
  { icon: FileIcon, title: 'Prepare the final package', copy: 'Export files and metadata for your stock submission workflow.' },
  { icon: FolderIcon, title: 'Keep your work connected', copy: 'Organize briefs, images, and export history in a local desktop workspace.' },
];

function Offer({ product, payment, localPage }: { product: CatalogProduct; payment: URL | null; localPage: boolean }) {
  const { license_terms: terms, pricing } = product;
  const trial = terms.entitlement === 'trial';
  const free = pricing.amount === 0;
  const checkout = payment && (!product.simulated_payment || localPage) ? checkoutHref(product, payment) : null;
  const duration = terms.duration_days === null ? 'No license expiry' : `${terms.duration_days} days from ${terms.starts_on === 'first_activation' ? 'your first activation' : 'license issuance'}`;
  const action = product.simulated_payment ? 'Try test checkout' : trial ? (free ? 'Start free trial' : 'Get trial license') : free ? 'Get free license' : 'Buy license';
  return <article className={`pricing-panel pricing-offer${trial ? ' pricing-trial' : ''}`} data-product-id={product.id}>
    <div className="pricing-product"><span className="pricing-caption">{trial ? 'Try it with your own workflow' : 'Make it your workspace'}</span><h3>{product.name}</h3><p>{product.description}</p></div>
    <div className="pricing-purchase"><div className="pricing-amount">{free ? 'Free' : formatIdr(pricing.amount)}{pricing.list_amount > pricing.amount && <span className="pricing-list-price">{formatIdr(pricing.list_amount)}</span>}</div><p className="pricing-payment-note">{free ? 'No card required' : 'One-time payment. No subscription.'}</p>{!free && pricing.display_usd && <p className="pricing-usd">About {pricing.display_usd} USD for reference. Checkout charges IDR.</p>}
      {pricing.promo && <p className="pricing-promo">{pricing.promo.name} <span>Code {pricing.promo.code}</span></p>}
      <ul className="pricing-terms"><li><CheckIcon size={16} />{duration}</li><li><CheckIcon size={16} />{terms.device_limit === 1 ? 'Activate on 1 device' : `Activate on up to ${terms.device_limit} devices`}</li>{terms.claim_limit !== null && <li><CheckIcon size={16} />{terms.claim_limit === 1 ? 'One claim' : `Up to ${terms.claim_limit} claims`} per email and installation</li>}</ul>
    </div>
    <div className="pricing-card-footer">{checkout ? <a className="button primary pricing-buy" href={checkout} data-umami-event={trial ? 'trial-start' : 'checkout-start'} data-umami-event-product={product.id}>{action}<ArrowUpRightIcon size={16} /></a> : <span className="pricing-unavailable">{product.simulated_payment ? 'Test checkout is unavailable here' : trial ? 'Trial is temporarily unavailable' : 'Checkout is not available yet'}</span>}<p className="pricing-delivery">{free ? 'Get your key, then download and activate Thoock.' : 'Your license key is issued after payment.'}</p></div>
  </article>;
}

export default function PricingSection() {
  const [state, setState] = useState<PricingState>({ status: 'loading' });
  const { visible, setVisible } = usePricingAvailability();
  useEffect(() => {
    if (!pricingEnabled) return;
    const payment = paymentOrigin(configuredPaymentOrigin, window.location.href);
    if (!payment) { setVisible(false); return; }
    const controller = new AbortController();
    setState({ status: 'loading' });
    const timeout = window.setTimeout(() => { setVisible(false); controller.abort(); }, 8000);
    fetch(new URL('/api/pricing', payment), { cache: 'no-store', signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error(`Pricing request failed: ${response.status}`);
        return parseCatalog(await response.json());
      })
      .then(products => { if (!controller.signal.aborted) { setState({ status: 'ready', products }); setVisible(products.length > 0); } })
      .catch(() => { if (!controller.signal.aborted) setVisible(false); })
      .finally(() => window.clearTimeout(timeout));
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [setVisible]);
  const payment = typeof window === 'undefined' ? null : paymentOrigin(configuredPaymentOrigin, window.location.href);
  const localPage = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
  // Keep trial first regardless of the catalog's creation order. IDs and terms remain API-owned.
  const products = state.status === 'ready' ? [...state.products].sort((a, b) => Number(b.license_terms.entitlement === 'trial') - Number(a.license_terms.entitlement === 'trial')) : [];
  if (!visible) return null;
  return <section className="section pricing-section container" id="pricing" aria-labelledby="pricing-title">
    <div className="pricing-heading"><span className="section-kicker">A workspace for your whole process</span><h2 id="pricing-title">Find your flow.<br />Make it yours.</h2><p>From the first opportunity to the final package. Choose a license, get your key, and bring your next batch into Thoock.</p></div>
    <div className="pricing-offers" aria-live="polite" aria-busy={state.status === 'loading'}>
      {state.status === 'loading' && <div className="pricing-panel pricing-loading" role="status"><span className="pricing-placeholder pricing-placeholder-title" /><span className="pricing-placeholder pricing-placeholder-copy" /><span className="pricing-placeholder pricing-placeholder-price" /><span className="pricing-placeholder pricing-placeholder-button" /><span className="sr-only">Checking current pricing</span></div>}
      {state.status === 'ready' && (products.length ? products.map(product => <Offer key={product.id} product={product} payment={payment} localPage={localPage} />) : <div className="pricing-panel pricing-message"><div><h3>No licenses available right now.</h3><p>Check back for available licenses. Existing license holders can still download the app.</p></div></div>)}
    </div>
    <div className="pricing-strengths"><h3>More than a place to add keywords.</h3><div className="pricing-strengths-grid">{strengths.map(({ icon: Icon, title, copy }) => <div className="pricing-strength" key={title}><span className="material-icon"><Icon size={20} /></span><div><h4>{title}</h4><p>{copy}</p></div></div>)}</div><p className="pricing-provider-note">Bring your own AI keys. The license covers Thoock; AI provider usage is billed separately. Provider-backed actions send relevant content to the service you choose.</p></div>
    <p className="pricing-existing">Already have a trial or paid license? <a href="/#download">Download Thoock <ArrowUpRightIcon size={13} /></a></p>
  </section>;
}
