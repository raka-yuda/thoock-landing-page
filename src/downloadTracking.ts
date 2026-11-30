type DownloadData = Record<string, string>;
type TrackerWindow = Window & { umami?: { track: (name: string, data: DownloadData) => unknown } };

// Native Umami attributes remain canonical. This fills gaps without double-counting
// ordinary clicks or delaying the browser's download behavior.
export function installDownloadTracking() {
  const script = document.querySelector<HTMLScriptElement>('script[data-website-id][src]');
  if (!script) return;
  const pending: DownloadData[] = [];
  const send = (data: DownloadData) => {
    const tracker = (window as TrackerWindow).umami;
    if (!tracker?.track) {
      if (pending.length < 50) pending.push(data);
      return;
    }
    try {
      Promise.resolve(tracker.track('desktop-download', data)).catch(() => {});
    } catch { /* Analytics failure must never block a download. */ }
  };
  script.addEventListener('load', () => {
    for (const data of pending.splice(0)) send(data);
  }, { once: true });
  script.addEventListener('error', () => { pending.length = 0; }, { once: true });

  const onDownload = (event: MouseEvent) => {
    if (event.type === 'auxclick' && event.button !== 1) return;
    const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
    if (!link) return;
    const url = new URL(link.href, location.href);
    if (url.origin !== location.origin || !/^\/downloads\/.+\.(?:dmg|zip|exe)$/i.test(url.pathname)) return;
    const nativeEvent = link.getAttribute('data-umami-event');
    if (nativeEvent && nativeEvent !== 'desktop-download') return;
    // The loaded tracker already handles normal, touch and modifier-key clicks.
    if (event.type === 'click' && nativeEvent && (window as TrackerWindow).umami?.track) return;
    const file = url.pathname.split('/').pop()!;
    const data: DownloadData = {
      file,
      format: file.split('.').pop()!.toUpperCase(),
      source: /^\/changelog(?:\/|$)/.test(location.pathname) ? 'changelog' : 'downloads',
    };
    const version = file.match(/^Thoock_([\d.]+)_/);
    if (version) data.version = version[1];
    if (/_macos_/i.test(file)) data.platform = 'macOS';
    if (/_windows_/i.test(file)) data.platform = 'Windows';
    if (/_arm64[_.]/i.test(file)) data.architecture = 'ARM64';
    if (/_x64[_.]/i.test(file)) data.architecture = 'x64';
    for (const attribute of link.attributes) {
      if (attribute.name.startsWith('data-umami-event-')) data[attribute.name.slice('data-umami-event-'.length)] = attribute.value;
    }
    // Read public download metadata only; query strings and fragments are excluded.
    send(data);
  };
  document.addEventListener('click', onDownload, true);
  document.addEventListener('auxclick', onDownload, true);
}
