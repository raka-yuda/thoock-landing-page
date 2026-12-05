import { PricingAvailabilityProvider, usePricingAvailability } from './PricingAvailability';
import { useEffect } from 'react';
import { BetaBadge } from './BetaBadge';
import { latestUpdate } from './changelog';
import type { ReactNode } from 'react';
import ArrowUpIcon from 'lucide-react/dist/esm/icons/arrow-up.mjs';
import ArrowUpRightIcon from 'lucide-react/dist/esm/icons/arrow-up-right.mjs';
import MoonIcon from 'lucide-react/dist/esm/icons/moon.mjs';
import SunIcon from 'lucide-react/dist/esm/icons/sun.mjs';
import { useEntranceMotion } from './useEntranceMotion';
import { useAppearance } from './useAppearance';

function Brand({ small = false }: { small?: boolean }) {
  return <a href="/#top" className={`brand ${small ? 'brand-small' : ''}`} aria-label="Thoock home"><img src="/thoock-icon.svg" width="38" height="38" alt="" /><span>Thoock</span></a>;
}

function ThemeToggle() {
  const { dark, toggleAppearance } = useAppearance();
  return <button className="icon-button theme-toggle" onClick={toggleAppearance} aria-label={`Switch to ${dark ? 'light' : 'dark'} appearance`}>{dark ? <SunIcon size={19} /> : <MoonIcon size={19} />}</button>;
}

function Header({ changelogPage = false }: { changelogPage?: boolean }) {
  const { visible: pricingEnabled } = usePricingAvailability();
  return <header className="header"><div className="header-inner"><div className="header-brand"><Brand /><BetaBadge version={latestUpdate.version} /></div><nav aria-label="Main navigation"><a href="/#workflow">Workflow</a><a href="/#workspace">Your workspace</a>{pricingEnabled && <a href="/#pricing">Pricing</a>}<a href="/changelog/" aria-current={changelogPage ? 'page' : undefined}>Changelog</a><a href="/#faq">FAQ</a></nav><div className="header-actions"><ThemeToggle /><a className="button primary nav-download" aria-label={pricingEnabled ? "Try Thoock" : "Download Thoock"} href={pricingEnabled ? "/#pricing" : "/#download"}><span className="nav-download-label">{pricingEnabled ? "Try Thoock" : <>Download<span className="nav-download-name"> Thoock</span></>}</span><ArrowUpRightIcon size={16} /></a></div></div></header>;
}

function Footer() {
  return <footer className="footer">
    <div className="container">
      <div className="footer-top">
        <div className="footer-identity">
          <Brand small />
          <p>A desktop workspace for stock-photo and footage creators.</p>
        </div>
        <nav className="footer-links" aria-label="Product">
          <h2>Product</h2>
          <a href="/#download">Downloads</a>
          <a href="/changelog/">Changelog</a>
        </nav>
        <nav className="footer-links" aria-label="Policies and support">
          <h2>Support</h2>
          <a href="mailto:help@thoock.ryuda.me">Contact support</a>
          <a href="/terms/">Terms &amp; Conditions</a>
          <a href="/refund-policy/">Refund Policy</a>
          <a href="/privacy/">Privacy Policy</a>
        </nav>
      </div>
      <div className="footer-bottom">
        <p>Independent of stock agencies.</p>
        <a href="#top">Back to top <ArrowUpIcon size={14} aria-hidden="true" /></a>
      </div>
    </div>
  </footer>;
}
export default function App({ pathname, children, onHydrated }: { pathname?: string; children: ReactNode; onHydrated?: () => void }) {
  const path = pathname ?? (typeof window === 'undefined' ? '/' : window.location.pathname);
  const changelogPage = /^\/changelog(?:\/|$)/.test(path);
  useEntranceMotion();
  useEffect(() => { onHydrated?.(); }, [onHydrated]);
  useEffect(() => {
    if (changelogPage) {
      document.title = 'Changelog | Thoock';
      document.querySelector('meta[name="description"]')?.setAttribute('content', 'The latest Thoock Desktop updates, new features, and improvements. Read what changed in each version.');
    } else {
      const redirectLegacyLink = () => {
        if (window.location.hash === '#changelog') window.location.replace('/changelog/');
      };
      redirectLegacyLink();
      window.addEventListener('hashchange', redirectLegacyLink);
      return () => window.removeEventListener('hashchange', redirectLegacyLink);
    }
  }, [changelogPage]);
  return <PricingAvailabilityProvider><a className="skip-link" href="#main">Skip to content</a><div id="top" /><Header changelogPage={changelogPage} />{children}<Footer /></PricingAvailabilityProvider>;
}
