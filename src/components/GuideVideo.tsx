import { VideoPreview } from './VideoPreview';

const videoAssets: Record<string, { poster: string; captions?: string }> = {
  '/videos/thoock-tutorial.mp4': {
    poster: '/videos/thoock-tutorial-poster.jpg',
    captions: '/videos/thoock-tutorial.vtt',
  },
  '/videos/guide-event-calendar.mp4': {
    poster: '/videos/guide-event-calendar-poster.jpg',
  },
};

export function GuideVideo({ src, title }: { src: string; title: string }) {
  const asset = videoAssets[src.split('#', 1)[0]];
  return <figure className="guide-video">
    <VideoPreview poster={asset?.poster ?? '/videos/thoock-tutorial-poster.jpg'} playLabel={title} renderPlayer={() =>
      <video src={src} aria-label={title} controls autoPlay playsInline
        ref={element => element?.focus({ preventScroll: true })}>
        {asset?.captions && <track kind="captions" src={asset.captions} srcLang="en" label="English" />}
        <a href={src}>Open the video</a>
      </video>}
    />
    <figcaption>{title}</figcaption>
    <noscript><a href={src}>Open the video</a></noscript>
  </figure>;
}
