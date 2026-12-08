import { useCallback, useEffect, useRef, useState } from 'react';
import ArrowUpRight from 'lucide-react/dist/esm/icons/arrow-up-right.mjs';
import ArrowRight from 'lucide-react/dist/esm/icons/arrow-right.mjs';
import Search from 'lucide-react/dist/esm/icons/search.mjs';
import X from 'lucide-react/dist/esm/icons/x.mjs';
import { findGuide, guideCollections, relatedGuides } from '../guides/catalog';
import type { GuideArticle } from '../guides/catalog';
import { GuideVideo } from '../components/GuideVideo';

const searchable = guideCollections.flatMap(collection => collection.articles.map(article => ({
  ...article,
  collection: collection.title,
  keywords: [article.title, article.description, collection.title, article.searchText].join(' ').toLowerCase(),
})));
const suggestedSearches = ['Install', 'License key', 'Export'];

function GuideRow({ url, title, detail }: { url: string; title: string; detail: string }) {
  return <li>
    <a className="guide-row" href={url}>
      <span className="guide-row-copy">
        <span className="guide-row-title">{title}</span>
        <span className="guide-row-detail">{detail}</span>
      </span>
      <ArrowRight className="guide-row-arrow" size={18} aria-hidden="true" />
    </a>
  </li>;
}

function GuideSearch() {
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const results = useRef<HTMLUListElement>(null);
  const motion = useRef<Animation | null>(null);
  const returnFocus = useRef<HTMLButtonElement | null>(null);
  const [query, setQuery] = useState('');
  const [isApple, setIsApple] = useState(true);
  const phrase = query.trim().toLowerCase().replace(/\s+/g, ' ');
  const terms = phrase ? phrase.split(' ') : [];
  const matches = terms.length ? searchable
    .filter(article => terms.every(term => article.keywords.includes(term)))
    .map(article => ({
      article,
      relevance: [article.title, article.description, article.searchText]
        .findIndex(text => text.toLowerCase().includes(phrase)),
    }))
    .sort((a, b) => (a.relevance < 0 ? 3 : a.relevance) - (b.relevance < 0 ? 3 : b.relevance))
    .map(({ article }) => article) : [];

  const openSearch = useCallback((initialQuery = '', opener = trigger.current) => {
    const panel = dialog.current;
    if (!panel || panel.open || !trigger.current) return;
    const start = trigger.current.getBoundingClientRect();
    returnFocus.current = opener;
    setQuery(initialQuery);
    panel.showModal();
    input.current?.focus({ preventScroll: true });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const end = panel.getBoundingClientRect();
    motion.current = panel.animate([
      { transform: `translate(${start.x - end.x}px, ${start.y - end.y}px)` },
      { transform: 'translate(0, 0)' },
    ], { duration: 280, easing: 'cubic-bezier(.22, 1, .36, 1)' });
  }, []);

  useEffect(() => {
    setIsApple(/Mac|iPhone|iPad|iPod/.test(navigator.platform));
    function handleShortcut(event: KeyboardEvent) {
      if (dialog.current?.open || event.defaultPrevented || event.isComposing || event.repeat) return;
      if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey) && !event.altKey && !event.shiftKey) {
        event.preventDefault();
        openSearch();
      }
    }
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [openSearch]);

  function closeSearch() {
    const panel = dialog.current;
    if (!panel?.open || panel.dataset.closing) return;
    if (!trigger.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      panel.close();
      return;
    }

    const current = panel.getBoundingClientRect();
    motion.current?.cancel();
    const origin = panel.getBoundingClientRect();
    const destination = trigger.current.getBoundingClientRect();
    const extraHeight = Math.max(0, origin.height - destination.height);
    panel.dataset.closing = 'true';
    const closing = panel.animate([
      {
        transform: `translate(${current.x - origin.x}px, ${current.y - origin.y}px)`,
        clipPath: 'inset(0 round var(--spotlight-radius))',
      },
      {
        transform: `translate(${destination.x - origin.x}px, ${destination.y - origin.y}px)`,
        clipPath: `inset(0 0 ${extraHeight}px round var(--spotlight-radius))`,
      },
    ], { duration: 240, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'forwards' });
    motion.current = closing;
    void closing.finished.then(() => panel.close(), () => {});
  }

  return <div className="guides-search">
    <button ref={trigger} type="button" className="guides-search-trigger" aria-haspopup="dialog"
      aria-keyshortcuts="Meta+K Control+K" onClick={() => openSearch()}>
      <Search size={22} aria-hidden="true" />
      <span>Search guides</span>
      <kbd aria-hidden="true">{isApple ? '⌘K' : 'Ctrl K'}</kbd>
    </button>
    <div className="guides-search-suggestions" role="group" aria-label="Suggested searches">
      {suggestedSearches.map(suggestion => <button type="button" aria-haspopup="dialog" key={suggestion}
        onClick={event => openSearch(suggestion, event.currentTarget)}>{suggestion}</button>)}
    </div>
    <dialog ref={dialog} className="guides-spotlight" aria-label="Search guides"
      onClose={() => {
        motion.current?.cancel();
        if (dialog.current) delete dialog.current.dataset.closing;
        setQuery('');
        returnFocus.current?.focus({ preventScroll: true });
      }}
      onCancel={event => {
        event.preventDefault();
        closeSearch();
      }}
      onClick={event => {
        if (event.target === event.currentTarget) closeSearch();
      }}
      onKeyDown={event => {
        if (event.nativeEvent.isComposing) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          closeSearch();
          return;
        }
        const links = Array.from(results.current?.querySelectorAll('a') ?? []);
        const current = links.findIndex(link => link === event.target);
        const isInput = event.target === input.current;
        if (isInput && event.key === 'Enter' && links.length) {
          event.preventDefault();
          links[0].click();
        } else if (event.key === 'ArrowDown' && links.length && (isInput || current >= 0)) {
          event.preventDefault();
          links[Math.min(current + 1, links.length - 1)].focus();
        } else if (event.key === 'ArrowUp' && current >= 0) {
          event.preventDefault();
          (current === 0 ? input.current : links[current - 1])?.focus();
        }
      }}>
      <div className="guides-search-field" role="search">
        <Search size={22} aria-hidden="true" />
        <input ref={input} aria-label="Search guides" type="search" value={query}
          onChange={event => setQuery(event.target.value)} placeholder="Search guides" />
        {query && <button type="button" className="guides-search-clear" onClick={() => {
          setQuery('');
          input.current?.focus();
        }}>Clear</button>}
        <button type="button" className="guides-search-clear" aria-label="Close search"
          onClick={closeSearch}><X size={19} aria-hidden="true" /></button>
      </div>
      {terms.length > 0 && <div className="guides-results">
        <p role="status">{matches.length ? `${matches.length} ${matches.length === 1 ? 'article' : 'articles'} found` : 'No articles found. Try a different term.'}</p>
        <ul ref={results} className="guides-list">
          {matches.map(article => <GuideRow key={article.url} url={article.url} title={article.title} detail={article.collection} />)}
        </ul>
      </div>}
    </dialog>
  </div>;
}

function GuideContents({ sections }: { sections: GuideArticle['sections'] }) {
  const nav = useRef<HTMLElement>(null);
  const [activeId, setActiveId] = useState<string>();

  useEffect(() => {
    const headings = sections.flatMap(({ id }) => document.getElementById(id) ?? []).reverse();
    let frame = 0;
    let threshold = 0;

    function update() {
      frame = 0;
      const current = headings.find(heading => heading.getBoundingClientRect().top <= threshold);
      setActiveId(current?.id);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    function measure() {
      threshold = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + 2;
      schedule();
    }

    const article = headings[0]?.closest('article');
    const resize = new ResizeObserver(measure);
    if (article) resize.observe(article);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener('hashchange', schedule);
    measure();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', measure);
      window.removeEventListener('hashchange', schedule);
    };
  }, [sections]);

  useEffect(() => {
    const container = nav.current;
    const link = container?.querySelector('[aria-current="location"]');
    if (!container || !link || container.scrollHeight <= container.clientHeight) return;
    const bounds = container.getBoundingClientRect();
    const current = link.getBoundingClientRect();
    if (current.top < bounds.top) container.scrollTop -= bounds.top - current.top;
    else if (current.bottom > bounds.bottom) container.scrollTop += current.bottom - bounds.bottom;
  }, [activeId]);

  if (!sections.length) return null;
  return <nav ref={nav} className="guide-contents" aria-labelledby="guide-contents-title">
    <h2 id="guide-contents-title">On this page</h2>
    <ul>
      {sections.map(section => <li key={section.id} className={section.level === 3 ? 'guide-contents-subsection' : undefined}>
        <a href={`#${section.id}`} aria-current={activeId === section.id ? 'location' : undefined}>{section.title}</a>
      </li>)}
    </ul>
  </nav>;
}

export default function GuidesPage({ pathname }: { pathname?: string }) {
  const { collection, article } = findGuide(pathname ?? (typeof window === 'undefined' ? '/guides/' : window.location.pathname));
  const related = collection && article ? relatedGuides(article, collection) : [];

  return <main className="interior-page guides container" id="main">
    {collection ? <>
      <nav className="guides-breadcrumb" aria-label="Breadcrumb">
        <a href="/guides/">Guides</a><span aria-hidden="true">/</span>
        {article ? <a href={collection.url}>{collection.title}</a> : <span aria-current="page">{collection.title}</span>}
      </nav>
      <header className="page-heading">
        <h1>{article?.title ?? collection.title}</h1>
        <p>{article?.description ?? collection.description}</p>
      </header>
      {article ? <div className={article.sections.length ? 'guide-article-layout has-contents' : 'guide-article-layout'}>
        <GuideContents sections={article.sections} />
        <div className="guide-article-main">
          <article className="guide-article">
            {article.blocks.map((block, index) => block.kind === 'video'
              ? <GuideVideo key={index} src={block.src} title={block.title} />
              : <div className="guide-article-copy" key={index} dangerouslySetInnerHTML={{ __html: block.html }} />)}
          </article>
          {related.length > 0 && <section className="guides-related" aria-labelledby="guides-related-title">
            <h2 id="guides-related-title">Related guides</h2>
            <ul className="guides-list guides-list-panel">
              {related.map(item => <GuideRow key={item.url} url={item.url} title={item.title} detail={item.description} />)}
            </ul>
          </section>}
        </div>
      </div> : <ul className="guides-list guides-list-panel">
        {collection.articles.map(item => <GuideRow key={item.url} url={item.url} title={item.title} detail={item.description} />)}
      </ul>}
    </> : <>
      <header className="page-heading page-heading-centered">
        <h1>Guides</h1>
        <p>Find out what Thoock can do and how to use it for your next stock batch.</p>
        <GuideSearch />
      </header>
      <nav className="guides-topics" aria-label="Guide collections">
        {guideCollections.map(item => <a className="guide-topic" key={item.slug} href={item.url}>
          <strong>{item.title}<ArrowUpRight size={17} aria-hidden="true" /></strong>
          <span className="guide-topic-summary">{item.description}</span>
          <span className="guide-topic-count">{item.articles.length} {item.articles.length === 1 ? 'article' : 'articles'}</span>
        </a>)}
      </nav>
      <section className="guides-featured" aria-labelledby="guides-featured-title">
        <h2 id="guides-featured-title">Start here</h2>
        <ul className="guides-list guides-list-panel">
          <GuideRow url="/guides/getting-started/overview/" title="How to use Thoock" detail="See how the workflow fits together." />
          <GuideRow url="/guides/getting-started/install-and-activate/" title="Install and activate Thoock" detail="Choose a download and use your license key." />
        </ul>
      </section>
    </>}
    <section className="guides-support" aria-labelledby="guide-support-title">
      <div><h2 id="guide-support-title">Still need help?</h2><p>Tell us what you’re trying to do and where you got stuck.</p></div>
      <a className="guide-inline-link" href="mailto:care@thoock.ryuda.me">Contact support <ArrowUpRight size={16} aria-hidden="true" /></a>
    </section>
  </main>;
}
