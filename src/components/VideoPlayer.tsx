import { useState } from "react";
import {
  Play, Pause, Volume2, VolumeX, Maximize, Settings,
  SkipForward, SkipBack, Subtitles, ChevronLeft,
} from "lucide-react";
import { Link } from "react-router-dom";

interface VideoPlayerProps {
  animeTitle: string;
  episodeTitle: string;
  episodeNumber: number;
  animeId: string;
  thumbnail?: string;
}

const VideoPlayer = ({ animeTitle, episodeTitle, episodeNumber, animeId, thumbnail }: VideoPlayerProps) => {
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(35);
  const [showControls, setShowControls] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  return (
    <div
      className="relative w-full aspect-video bg-background rounded-xl overflow-hidden group"
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => setShowControls(!playing)}
    >
      {/* Video placeholder */}
      <img src={thumbnail} alt={episodeTitle} className="w-full h-full object-cover" />

      {/* Dark overlay */}
      <div className={`absolute inset-0 bg-background/40 transition-opacity duration-300 ${showControls ? "opacity-100" : "opacity-0"}`} />

      {/* Top bar */}
      <div className={`absolute top-0 left-0 right-0 p-4 flex items-center gap-4 transition-opacity duration-300 ${showControls ? "opacity-100" : "opacity-0"}`}>
        <Link to={`/anime/${animeId}`} className="p-2 rounded-lg bg-background/50 backdrop-blur-sm text-foreground hover:bg-background/70 transition-colors">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <p className="text-xs text-muted-foreground">{animeTitle}</p>
          <p className="text-sm font-semibold text-foreground">E{episodeNumber} - {episodeTitle}</p>
        </div>
      </div>

      {/* Center play button */}
      <button
        onClick={() => setPlaying(!playing)}
        className="absolute inset-0 flex items-center justify-center"
      >
        <div className={`p-5 rounded-full bg-primary/90 text-primary-foreground backdrop-blur-sm transition-all ${showControls ? "scale-100 opacity-100" : "scale-90 opacity-0"}`}>
          {playing ? <Pause size={32} /> : <Play size={32} fill="currentColor" />}
        </div>
      </button>

      {/* Bottom controls */}
      <div className={`absolute bottom-0 left-0 right-0 p-4 transition-opacity duration-300 ${showControls ? "opacity-100" : "opacity-0"}`}>
        {/* Progress bar */}
        <div
          className="w-full h-1 bg-secondary rounded-full mb-4 cursor-pointer group/progress"
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            setProgress(((e.clientX - rect.left) / rect.width) * 100);
          }}
        >
          <div className="relative h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }}>
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-primary opacity-0 group-hover/progress:opacity-100 transition-opacity" />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={() => setPlaying(!playing)} className="p-1.5 text-foreground hover:text-primary transition-colors">
              {playing ? <Pause size={20} /> : <Play size={20} fill="currentColor" />}
            </button>
            <button className="p-1.5 text-foreground hover:text-primary transition-colors">
              <SkipBack size={18} />
            </button>
            <button className="p-1.5 text-foreground hover:text-primary transition-colors">
              <SkipForward size={18} />
            </button>
            <button onClick={() => setMuted(!muted)} className="p-1.5 text-foreground hover:text-primary transition-colors">
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <span className="text-xs text-muted-foreground ml-2">8:12 / 23:45</span>
          </div>

          <div className="flex items-center gap-2">
            <button className="p-1.5 text-foreground hover:text-primary transition-colors">
              <Subtitles size={18} />
            </button>
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-1.5 text-foreground hover:text-primary transition-colors relative"
            >
              <Settings size={18} />
              {showSettings && (
                <div className="absolute bottom-10 right-0 w-48 rounded-xl bg-card border border-border p-3 card-shadow">
                  <p className="text-xs font-semibold text-foreground mb-2">Quality</p>
                  {["1080p", "720p", "480p", "360p"].map((q) => (
                    <button
                      key={q}
                      className={`block w-full text-left text-xs px-3 py-1.5 rounded-lg transition-colors ${
                        q === "1080p" ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-secondary"
                      }`}
                    >
                      {q} {q === "1080p" && "✓"}
                    </button>
                  ))}
                </div>
              )}
            </button>
            <button className="p-1.5 text-foreground hover:text-primary transition-colors">
              <Maximize size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default VideoPlayer;
