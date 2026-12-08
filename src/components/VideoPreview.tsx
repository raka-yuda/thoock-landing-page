import { useState, type ReactNode } from 'react';
import PlayIcon from 'lucide-react/dist/esm/icons/play.mjs';

export function VideoPreview({ poster, playLabel, renderPlayer }: {
  poster: string;
  playLabel: string;
  renderPlayer: () => ReactNode;
}) {
  const [playing, setPlaying] = useState(false);
  return <div className="tutorial-player">
    {playing ? renderPlayer() :
      <button type="button" className="tutorial-play" aria-label={playLabel} onClick={() => setPlaying(true)}>
        <img src={poster} alt="" width="1920" height="1080" loading="lazy" />
        <span><PlayIcon size={24} aria-hidden="true" /></span>
      </button>}
  </div>;
}
