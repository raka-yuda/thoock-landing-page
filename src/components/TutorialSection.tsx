import { VideoPreview } from './VideoPreview';

const videoId = 'tUZWcQ-UvGQ';
const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;

export default function TutorialSection() {
  return <section className="section container tutorial-section" id="tutorial" aria-labelledby="tutorial-title">
    <div className="tutorial-heading"><div><span className="section-kicker">See Thoock in action</span><h2 id="tutorial-title">From an opportunity<br />to a finished package.</h2></div><p>Follow a batch through research, briefs, image review, and export.</p></div>
    <VideoPreview poster="/videos/thoock-tutorial-poster.jpg" playLabel="Play the Thoock tutorial" renderPlayer={() =>
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&controls=0`}
        title="Thoock desktop workflow tutorial"
        width="1920"
        height="1080"
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        ref={frame => { frame?.focus(); }}
      />}
    />
    <div className="tutorial-links">
      <a className="text-link tutorial-youtube" href={watchUrl}>Watch on YouTube</a>
      <a className="text-link tutorial-youtube" href="/guides/">Read the guides</a>
    </div>
  </section>;
}
