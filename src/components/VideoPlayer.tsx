import { useState, useRef, useEffect, useCallback } from "react";
import {
  Play, Pause, Volume2, VolumeX, Maximize, Minimize, Settings,
  SkipForward, SkipBack, ChevronLeft, Loader2, Check,
} from "lucide-react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";

interface VideoPlayerProps {
  animeTitle: string;
  episodeTitle: string;
  episodeNumber: number;
  animeSlug: string;
  thumbnail?: string;
  videoUrl?: string;
  initialProgress?: number;
  autoPlay?: boolean;
  onProgressUpdate?: (currentTime: number, duration: number) => void;
  onEnded?: () => void;
}

const formatTime = (seconds: number) => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  return `${m}:${s.toString().padStart(2, "0")}`;
};

const QUALITY_OPTIONS = ["Auto", "1080p", "720p", "480p", "360p"];
const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

const VideoPlayer = ({ animeTitle, episodeTitle, episodeNumber, animeSlug, thumbnail, videoUrl, initialProgress, autoPlay = false, onProgressUpdate, onEnded }: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [settingsTab, setSettingsTab] = useState<"main" | "quality" | "speed">("main");
  const [selectedQuality, setSelectedQuality] = useState("Auto");
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const hideTimeout = useRef<ReturnType<typeof setTimeout>>();
  const progressSaveInterval = useRef<ReturnType<typeof setInterval>>();
  const hasRestoredProgress = useRef(false);

  const hasVideo = !!videoUrl;

  const scheduleHide = useCallback(() => {
    if (hideTimeout.current) clearTimeout(hideTimeout.current);
    setShowControls(true);
    if (playing) {
      hideTimeout.current = setTimeout(() => { setShowControls(false); setShowSettings(false); }, 3000);
    }
  }, [playing]);

  useEffect(() => {
    return () => { if (hideTimeout.current) clearTimeout(hideTimeout.current); };
  }, []);

  useEffect(() => {
    if (!playing) setShowControls(true);
    else scheduleHide();
  }, [playing, scheduleHide]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!hasVideo || !videoRef.current) return;
      const target = e.target as HTMLElement;
      if (target.tagName === "INPUT" || target.tagName === "TEXTAREA") return;

      switch (e.key) {
        case " ":
        case "k":
          e.preventDefault();
          togglePlay();
          break;
        case "ArrowLeft":
          e.preventDefault();
          skip(-10);
          break;
        case "ArrowRight":
          e.preventDefault();
          skip(10);
          break;
        case "f":
          e.preventDefault();
          toggleFullscreen();
          break;
        case "m":
          e.preventDefault();
          toggleMute();
          break;
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [hasVideo, playing, muted]);

  // Restore initial progress
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !initialProgress || hasRestoredProgress.current) return;
    const handleLoaded = () => {
      if (!hasRestoredProgress.current && initialProgress > 0 && initialProgress < video.duration - 2) {
        video.currentTime = initialProgress;
        hasRestoredProgress.current = true;
      }
    };
    if (video.readyState >= 1) handleLoaded();
    else video.addEventListener("loadedmetadata", handleLoaded);
    return () => video.removeEventListener("loadedmetadata", handleLoaded);
  }, [initialProgress, videoUrl]);

  // Save progress every 10 seconds
  useEffect(() => {
    if (progressSaveInterval.current) clearInterval(progressSaveInterval.current);
    if (playing && onProgressUpdate && videoRef.current) {
      progressSaveInterval.current = setInterval(() => {
        const v = videoRef.current;
        if (v && v.duration) onProgressUpdate(v.currentTime, v.duration);
      }, 10000);
    }
    return () => { if (progressSaveInterval.current) clearInterval(progressSaveInterval.current); };
  }, [playing, onProgressUpdate]);

  const togglePlay = () => {
    if (!videoRef.current || !hasVideo) return;
    if (playing) {
      videoRef.current.pause();
      if (onProgressUpdate && videoRef.current.duration) {
        onProgressUpdate(videoRef.current.currentTime, videoRef.current.duration);
      }
    } else {
      videoRef.current.play();
    }
  };

  const handleTimeUpdate = () => {
    if (!videoRef.current) return;
    const ct = videoRef.current.currentTime;
    const dur = videoRef.current.duration || 1;
    setCurrentTime(ct);
    setProgress((ct / dur) * 100);
    if (videoRef.current.buffered.length > 0) {
      setBuffered((videoRef.current.buffered.end(videoRef.current.buffered.length - 1) / dur) * 100);
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const pct = (e.clientX - rect.left) / rect.width;
    videoRef.current.currentTime = pct * (videoRef.current.duration || 0);
  };

  const handleVolumeChange = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!videoRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const vol = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    videoRef.current.volume = vol;
    setVolume(vol);
    setMuted(vol === 0);
  };

  const toggleMute = () => {
    if (!videoRef.current) return;
    const newMuted = !muted;
    videoRef.current.muted = newMuted;
    setMuted(newMuted);
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      await containerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      await document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const skip = (seconds: number) => {
    if (!videoRef.current) return;
    videoRef.current.currentTime = Math.max(0, Math.min(videoRef.current.duration, videoRef.current.currentTime + seconds));
  };

  const changeSpeed = (speed: number) => {
    if (!videoRef.current) return;
    videoRef.current.playbackRate = speed;
    setPlaybackSpeed(speed);
    setSettingsTab("main");
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-video bg-black rounded-xl overflow-hidden group"
      onMouseMove={scheduleHide}
      onMouseLeave={() => { if (playing) { setShowControls(false); setShowSettings(false); } }}
    >
      {/* Video element */}
      {hasVideo ? (
        <video
          ref={videoRef}
          src={videoUrl}
          poster={thumbnail}
          className="w-full h-full object-contain bg-black"
          autoPlay={autoPlay}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={() => setDuration(videoRef.current?.duration || 0)}
          onWaiting={() => setLoading(true)}
          onCanPlay={() => setLoading(false)}
          onEnded={() => onEnded?.()}
          preload="metadata"
          playsInline
        />
      ) : (
        <>
          {thumbnail ? (
            <img src={thumbnail} alt={episodeTitle} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center bg-secondary">
              <Play size={48} className="text-muted-foreground" />
            </div>
          )}
        </>
      )}

      {/* Dark overlay */}
      <div className={`absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 transition-opacity duration-300 ${showControls ? "opacity-100" : "opacity-0"} pointer-events-none`} />

      {/* Loading spinner */}
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <Loader2 size={40} className="animate-spin text-primary" />
        </div>
      )}

      {/* Top bar */}
      <div className={`absolute top-0 left-0 right-0 p-4 flex items-center gap-4 transition-opacity duration-300 z-10 ${showControls ? "opacity-100" : "opacity-0"}`}>
        <Link to={`/anime/${animeSlug}`} className="p-2 rounded-lg bg-background/50 backdrop-blur-sm text-foreground hover:bg-background/70 transition-colors">
          <ChevronLeft size={20} />
        </Link>
        <div>
          <p className="text-xs text-white/70">{animeTitle}</p>
          <p className="text-sm font-semibold text-white">E{episodeNumber} - {episodeTitle}</p>
        </div>
      </div>

      {/* Center play button */}
      {!loading && (
        <button
          onClick={togglePlay}
          className="absolute inset-0 flex items-center justify-center z-[5]"
        >
          <div className={`p-5 rounded-full bg-primary/90 text-primary-foreground backdrop-blur-sm transition-all ${showControls && !playing ? "scale-100 opacity-100" : playing && showControls ? "scale-90 opacity-70" : "scale-90 opacity-0"}`}>
            {playing ? <Pause size={32} /> : <Play size={32} fill="currentColor" />}
          </div>
        </button>
      )}

      {/* Settings Menu */}
      <AnimatePresence>
        {showSettings && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute bottom-20 right-4 z-20 w-52 bg-background/95 backdrop-blur-xl rounded-xl border border-border shadow-2xl overflow-hidden"
          >
            {settingsTab === "main" && (
              <div className="py-1">
                <button
                  onClick={() => setSettingsTab("quality")}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-foreground hover:bg-secondary/60 transition-colors"
                >
                  <span>Quality</span>
                  <span className="text-xs text-primary font-medium">{selectedQuality}</span>
                </button>
                <button
                  onClick={() => setSettingsTab("speed")}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-foreground hover:bg-secondary/60 transition-colors"
                >
                  <span>Speed</span>
                  <span className="text-xs text-primary font-medium">{playbackSpeed}x</span>
                </button>
              </div>
            )}
            {settingsTab === "quality" && (
              <div className="py-1">
                <button
                  onClick={() => setSettingsTab("main")}
                  className="w-full text-left px-4 py-2 text-xs text-muted-foreground hover:bg-secondary/60 transition-colors flex items-center gap-1"
                >
                  <ChevronLeft size={12} /> Quality
                </button>
                {QUALITY_OPTIONS.map((q) => (
                  <button
                    key={q}
                    onClick={() => { setSelectedQuality(q); setSettingsTab("main"); }}
                    className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-foreground hover:bg-secondary/60 transition-colors"
                  >
                    <span>{q}</span>
                    {selectedQuality === q && <Check size={14} className="text-primary" />}
                  </button>
                ))}
              </div>
            )}
            {settingsTab === "speed" && (
              <div className="py-1">
                <button
                  onClick={() => setSettingsTab("main")}
                  className="w-full text-left px-4 py-2 text-xs text-muted-foreground hover:bg-secondary/60 transition-colors flex items-center gap-1"
                >
                  <ChevronLeft size={12} /> Speed
                </button>
                {SPEED_OPTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => changeSpeed(s)}
                    className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-foreground hover:bg-secondary/60 transition-colors"
                  >
                    <span>{s === 1 ? "Normal" : `${s}x`}</span>
                    {playbackSpeed === s && <Check size={14} className="text-primary" />}
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom controls */}
      <div className={`absolute bottom-0 left-0 right-0 p-4 transition-opacity duration-300 z-10 ${showControls ? "opacity-100" : "opacity-0"}`}>
        {/* Progress bar */}
        <div
          className="w-full h-1.5 bg-white/20 rounded-full mb-4 cursor-pointer group/progress relative"
          onClick={handleSeek}
        >
          <div className="absolute inset-y-0 left-0 rounded-full bg-white/20 transition-all" style={{ width: `${buffered}%` }} />
          <div className="relative h-full rounded-full bg-primary transition-all" style={{ width: `${progress}%` }}>
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-primary border-2 border-white shadow-lg opacity-0 group-hover/progress:opacity-100 transition-opacity" />
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button onClick={togglePlay} className="p-1.5 text-white hover:text-primary transition-colors">
              {playing ? <Pause size={20} /> : <Play size={20} fill="currentColor" />}
            </button>
            <button onClick={() => skip(-10)} className="p-1.5 text-white hover:text-primary transition-colors">
              <SkipBack size={18} />
            </button>
            <button onClick={() => skip(10)} className="p-1.5 text-white hover:text-primary transition-colors">
              <SkipForward size={18} />
            </button>
            <button onClick={toggleMute} className="p-1.5 text-white hover:text-primary transition-colors">
              {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <div className="w-16 h-1 bg-white/20 rounded-full cursor-pointer hidden sm:block" onClick={handleVolumeChange}>
              <div className="h-full rounded-full bg-white transition-all" style={{ width: `${muted ? 0 : volume * 100}%` }} />
            </div>
            <span className="text-xs text-white/70 ml-2">
              {hasVideo ? `${formatTime(currentTime)} / ${formatTime(duration)}` : "0:00 / 0:00"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => { setShowSettings(!showSettings); setSettingsTab("main"); }}
              className={`p-1.5 transition-colors ${showSettings ? "text-primary" : "text-white hover:text-primary"}`}
            >
              <Settings size={18} />
            </button>
            <button onClick={toggleFullscreen} className="p-1.5 text-white hover:text-primary transition-colors">
              {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
            </button>
          </div>
        </div>
      </div>

      {/* No video overlay */}
      {!hasVideo && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/60">
          <div className="text-center">
            <Play size={48} className="text-white/50 mx-auto mb-2" />
            <p className="text-white/70 text-sm">No video available</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default VideoPlayer;
