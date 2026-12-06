import { downloadAnalytics } from '../analytics';
import { BetaBadge } from '../BetaBadge';
import ChevronDownIcon from 'lucide-react/dist/esm/icons/chevron-down.mjs';
import ArrowRightIcon from 'lucide-react/dist/esm/icons/arrow-right.mjs';
import { changelog, formatUpdateDate } from '../changelog';
import { releaseHistory, latestReleaseVersion, formatFileSize } from '../releases';

export default function ChangelogPage() {
  return <main id="main" className="changelog-page">
    <header className="changelog-page-heading container">
      <a href="/" className="text-link changelog-back"><ArrowRightIcon size={14} /> Back to Thoock</a>
      <h1>What’s new.</h1>
      <p>Release notes and downloads for Thoock Desktop.</p>
    </header>
    <div id="previous-releases" className="release-history container">{changelog.map((entry) => {
      const release = releaseHistory.find(item => item.version === entry.version);
      const latest = latestReleaseVersion === entry.version;
      return <article className="release-entry" key={entry.version} id={`v${entry.version}`} aria-labelledby={`release-${entry.version}`}>
      <aside className="release-meta"><div className="release-version-row"><a href={`#v${entry.version}`} className="release-version" aria-label={`Link to version ${entry.version}`}>v{entry.version}</a><BetaBadge version={entry.version} /></div>{release && <time dateTime={entry.date}>{formatUpdateDate(entry.date)}</time>}{latest && <span className="latest-badge">Latest update</span>}</aside>
      <div className="release-content"><h2 id={`release-${entry.version}`}>{entry.title}</h2><p className="release-summary">{entry.summary}</p>
        {latest && <figure className="release-figure"><img src="/screenshots/v1-review-queue.webp" srcSet="/screenshots/v1-review-queue-480.webp 480w, /screenshots/v1-review-queue-800.webp 800w, /screenshots/v1-review-queue.webp 1500w" sizes="(max-width: 767px) calc(100vw - 40px), 753px" width="1500" height="919" alt="Current Thoock desktop review queue with candidate images and quality-review controls." /></figure>}
        <div className="release-availability"><span className="build-label">{release ? entry.status : 'Coming soon'}</span><p>{release ? entry.availability : 'Downloads will be available when this release is ready.'}</p>{release && <div className="release-downloads" aria-label={`Downloads for version ${entry.version}`}>
          {release.downloads.map(download => <div className="release-download" key={download.platform}>
            <a className="text-link" {...downloadAnalytics(download, 'changelog')} href={download.url} download={download.url.split('/').pop()}>{download.platform} · {download.architecture} · {formatFileSize(download.bytes)} <ArrowRightIcon size={14} /></a>
            {download.alternativeUrl && <a className="text-link" {...downloadAnalytics(download, 'changelog', download.alternativeUrl)} href={download.alternativeUrl} download={download.alternativeUrl.split('/').pop()}>macOS ZIP <ArrowRightIcon size={14} /></a>}
          </div>)}
          <a className="text-link" href={release.checksumsUrl}>SHA-256 checksums <ArrowRightIcon size={14} /></a>
        </div>}</div>
        <details className="release-notes" open={entry.version === '1.0.0' || undefined}>
          <summary>Release notes <ChevronDownIcon size={16} aria-hidden="true" /></summary>
          <div className="release-highlights">{entry.highlights.map(item => <section key={item.label}><h3>{item.label}</h3><p>{item.text}</p></section>)}</div>
          <section className="release-improvements"><h3>Also in this update</h3><ul>{entry.details.map(detail => <li key={detail}>{detail}</li>)}</ul></section>
        </details>
      </div>
    </article>;
    })}</div>
    <div className="changelog-end container"><a href="/#download" className="text-link">Back to downloads <ArrowRightIcon size={14} /></a></div>
  </main>;
}
