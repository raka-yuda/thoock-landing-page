import { useState } from 'react';
import PlayIcon from 'lucide-react/dist/esm/icons/play.mjs';

const videoId = 'tUZWcQ-UvGQ';
const watchUrl = `https://www.youtube.com/watch?v=${videoId}`;

export default function TutorialSection() {
  const [playing, setPlaying] = useState(false);

  return <section className="section container tutorial-section" id="tutorial" aria-labelledby="tutorial-title">
    <div className="tutorial-heading"><div><span className="section-kicker">See Thoock in action</span><h2 id="tutorial-title">From an opportunity<br />to a finished package.</h2></div><p>Follow a batch through research, briefs, image review, and export.</p></div>
    <div className="tutorial-player">
      {playing ? <iframe
        src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&playsinline=1&controls=0`}
        title="Thoock desktop workflow tutorial"
        width="1920"
        height="1080"
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        ref={frame => { frame?.focus(); }}
      /> : <button type="button" className="tutorial-play" aria-label="Play the Thoock tutorial" onClick={() => setPlaying(true)}>
        <img src="/videos/thoock-tutorial-poster.jpg" alt="" width="1920" height="1080" loading="lazy" />
        <span><PlayIcon size={24} aria-hidden="true" /></span>
      </button>}
    </div>
    <a className="text-link tutorial-youtube" href={watchUrl}>Watch on YouTube</a>
  </section>;
}
