import { useId, useLayoutEffect, useRef, useState } from 'react';
import ArrowsOutSimpleIcon from 'lucide-react/dist/esm/icons/maximize-2.mjs';
import XIcon from 'lucide-react/dist/esm/icons/x.mjs';
import './features.css';

const previews = {
  'calendar': { image: 'v1-calendar', title: 'Event Calendar', caption: 'Browse occasions by month.', alt: 'Thoock Event Calendar window. Browse occasions by month.', width: 1200, height: 735 },
  'event-research': { image: 'v1-event-research', title: 'Event research', caption: 'Edit the research form with occasion context filled in.', alt: 'Thoock Event research window. Edit the research form with occasion context filled in.', width: 1200, height: 735 },
  'creative': { image: 'v1-creative', title: 'Creative generation', caption: 'A selected example with its draft prompt.', alt: 'Thoock Creative generation window. A selected example with its draft prompt.', width: 1200, height: 735 },
  'editor': { image: 'v1-editor', title: 'Image editor', caption: 'Preview edits before applying them.', alt: 'Thoock Image editor window. Preview edits before applying them.', width: 1200, height: 735 },
  'export': { image: 'v1-export', title: 'Export preparation', caption: 'Check agency readiness before packaging.', alt: 'Thoock Export preparation window. Check agency readiness before packaging.', width: 1200, height: 735 },
};
type Preview = keyof typeof previews;
const pairedScreen = '(max-width: 767px) calc(100vw - 40px), 50vw';
const wideScreen = '(max-width: 767px) calc(100vw - 40px), (max-width: 1100px) 85vw, 1040px';

export default function FeatureShowcase() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const titleId = useId();
  const item = preview === null ? null : previews[preview];

  useLayoutEffect(() => {
    if (preview === null) return;
    const element = dialog.current!;
    element.showModal();
    return () => { if (element.open) element.close(); };
  }, [preview]);

  function screenshot(value: Preview, sizes = pairedScreen, className = '') {
    const screen = previews[value];
    return <figure className={`product-screen ${className}`}>
      <button className="feature-preview" onClick={() => setPreview(value)} aria-label={`Enlarge ${screen.title.toLowerCase()} screenshot`}>
        <img src={`/screenshots/${screen.image}.webp`} srcSet={`/screenshots/${screen.image}-480.webp 480w, /screenshots/${screen.image}-800.webp 800w, /screenshots/${screen.image}.webp ${screen.width}w`} sizes={sizes} alt={screen.alt} width={screen.width} height={screen.height} loading="lazy" decoding="async" />
        <span className="preview-expand" aria-hidden="true"><ArrowsOutSimpleIcon size={15} /></span>
      </button>
      <figcaption>{screen.caption}</figcaption>
    </figure>;
  }

  return <section className="section container feature-showcase" id="workflow" aria-labelledby="workflow-title">
    <div className="feature-intro"><span className="section-kicker">A place for the whole process</span><h2 id="workflow-title">One idea. Many possibilities.<br />One place to bring it together.</h2><p>Plan around real occasions, create and refine your work, then prepare it for stock agencies.</p></div>

    <div className="feature-board">
      <article className="feature-card story-planning" aria-labelledby="planning-title">
        <div className="story-heading"><h3 id="planning-title">Plan around real occasions.</h3><p>Browse the Event Calendar by market and category. Carry an occasion into an editable research form, then use your findings to shape a commercial brief.</p></div>
        <div className="story-scene making-scene">{screenshot('calendar')}{screenshot('event-research')}</div>
      </article>

      <article className="feature-card story-making" aria-labelledby="making-title">
        <div className="story-heading"><h3 id="making-title">Create, refine, and review.</h3><p>Start an editable Creative design from an example, save revisions, and render stills or video locally. Bring your own images into Review to preview edits, check quality, and refine metadata while keeping the originals.</p></div>
        <div className="story-scene making-scene">{screenshot('creative')}{screenshot('editor')}</div>
      </article>

      <article className="feature-card story-delivery" aria-labelledby="delivery-title">
        <div className="story-heading"><h3 id="delivery-title">Prepare for submission.</h3><p>Check readiness and prepare media and CSVs for destinations such as Adobe Stock, Shutterstock, and iStock / Getty Images via DeepMeta. Submit your work to each agency yourself.</p></div>
        <div className="story-scene">{screenshot('export', wideScreen)}</div>
      </article>
    </div>

    <dialog ref={dialog} className="image-dialog" aria-labelledby={titleId} onClose={() => setPreview(null)} onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div className="dialog-heading"><strong id={titleId}>{item ? `${item.title} in Thoock` : 'Screenshot preview'}</strong><button className="icon-button" onClick={() => dialog.current?.close()} aria-label="Close screenshot"><XIcon size={20} /></button></div>
      {item && <><img src={`/screenshots/${item.image}-full.webp`} alt={item.alt} /><p>{item.caption}</p></>}
    </dialog>
  </section>;
}
