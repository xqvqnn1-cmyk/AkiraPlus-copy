import { useState, useRef, useEffect, useCallback } from "react";
import {
  Play, Pause, Volume2, VolumeX, Maximize, Minimize, Settings,
  SkipForward, SkipBack, ChevronLeft, Loader2, Check,
} from "lucide-react";
import { Link } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import Hls from "hls.js";

interface AdBreak {
  id: string;
  trigger_at_seconds: number;
  duration_seconds: number;
  video_url: string;
  title?: string;
}

interface VideoPlayerProps {
  animeTitle: string;
  episodeTitle: string;
  episodeNumber: number;
  animeSlug: string;
  thumbnail?: string;
  videoUrl?: string;
  initialProgress?: number;
  autoPlay?: boolean;
  ads?: AdBreak[];
  isPremium?: boolean;
  skipIntroStart?: number | null;
  skipIntroEnd?: number | null;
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

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

const VideoPlayer = ({
  animeTitle, episodeTitle, episodeNumber, animeSlug, thumbnail, videoUrl,
  initialProgress, autoPlay = false, ads = [], isPremium = false,
  skipIntroStart, skipIntroEnd,
  onProgressUpdate, onEnded,
}: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const adVideoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const hlsRef = useRef<Hls | null>(null);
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
  const [qualityLevels, setQualityLevels] = useState<{ label: string; index: number }[]>([]);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const hideTimeout = useRef<ReturnType<typeof setTimeout>>();
  const progressSaveInterval = useRef<ReturnType<typeof setInterval>>();
  const hasRestoredProgress = useRef(false);

  // Ad state
  const [playingAd, setPlayingAd] = useState(false);
  const [currentAd, setCurrentAd] = useState<AdBreak | null>(null);
  const [adTimeRemaining, setAdTimeRemaining] = useState(0);
  const [playedAdIds, setPlayedAdIds] = useState<Set<string>>(new Set());
  const adCheckRef = useRef(false);

  const hasVideo = !!videoUrl;
  const showAds = !isPremium && ads.length > 0;
  const isHls = videoUrl?.includes(".m3u8");

  // HLS setup
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoUrl) return;

    // Cleanup previous HLS instance
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        startLevel: -1, // auto
        capLevelToPlayerSize: true,
      });
      hlsRef.current = hls;
      hls.loadSource(videoUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
        const levels = data.levels.map((level, index) => ({
          label: `${level.height}p`,
          index,
        }));
        // Add auto option
        setQualityLevels([{ label: "Auto", index: -1 }, ...levels]);
        setSelectedQuality("Auto");

        if (autoPlay) video.play().catch(() => {});
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
        if (hlsRef.current && hlsRef.current.autoLevelEnabled) {
          const level = hls.levels[data.level];
          if (level) setSelectedQuality(`Auto (${level.height}p)`);
        }
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              hls.destroy();
              break;
          }
        }
      });
    } else if (isHls && video.canPlayType("application/vnd.apple.mpegurl")) {
      // Safari native HLS
      video.src = videoUrl;
      setQualityLevels([{ label: "Auto", index: -1 }]);
      if (autoPlay) video.play().catch(() => {});
    } else {
      // Regular MP4 fallback
      video.src = videoUrl;
      setQualityLevels([{ label: "Auto", index: -1 }]);
      if (autoPlay) video.play().catch(() => {});
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [videoUrl, isHls, autoPlay]);

  const switchQuality = (label: string, index: number) => {
    if (hlsRef.current) {
      if (index === -1) {
        hlsRef.current.currentLevel = -1; // auto
        setSelectedQuality("Auto");
      } else {
        hlsRef.current.currentLevel = index;
        setSelectedQuality(label);
      }
    }
    setSettingsTab("main");
  };

  const scheduleHide = useCallback(() => {
    if (hideTimeout.current) clearTimeout(hideTimeout.current);
    setShowControls(true);
    if (playing && !playingAd) {
      hideTimeout.current = setTimeout(() => { setShowControls(false); setShowSettings(false); }, 3000);
    }
  }, [playing, playingAd]);

  useEffect(() => {
    return () => { if (hideTimeout.current) clearTimeout(hideTimeout.current); };
  }, []);

  useEffect(() => {
    if (!playing || playingAd) setShowControls(true);
    else scheduleHide();
  }, [playing, playingAd, scheduleHide]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (!hasVideo || !videoRef.current || playingAd) return;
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
  }, [hasVideo, playing, muted, playingAd]);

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
    if (playing && !playingAd && onProgressUpdate && videoRef.current) {
      progressSaveInterval.current = setInterval(() => {
        const v = videoRef.current;
        if (v && v.duration) onProgressUpdate(v.currentTime, v.duration);
      }, 10000);
    }
    return () => { if (progressSaveInterval.current) clearInterval(progressSaveInterval.current); };
  }, [playing, playingAd, onProgressUpdate]);

  // Check for ad triggers
  useEffect(() => {
    if (!showAds || playingAd || !playing) return;
    const checkAd = () => {
      if (adCheckRef.current || !videoRef.current) return;
      const ct = videoRef.current.currentTime;
      for (const ad of ads) {
        if (playedAdIds.has(ad.id)) continue;
        if (Math.abs(ct - ad.trigger_at_seconds) < 0.5) {
          adCheckRef.current = true;
          triggerAd(ad);
          return;
        }
      }
    };
    const interval = setInterval(checkAd, 250);
    return () => clearInterval(interval);
  }, [showAds, playingAd, playing, ads, playedAdIds]);

  const triggerAd = (ad: AdBreak) => {
    if (!videoRef.current) return;
    videoRef.current.pause();
    setCurrentAd(ad);
    setPlayingAd(true);
    setAdTimeRemaining(ad.duration_seconds);
  };

  const handleAdEnded = () => {
    if (currentAd) setPlayedAdIds((prev) => new Set(prev).add(currentAd.id));
    setPlayingAd(false);
    setCurrentAd(null);
    adCheckRef.current = false;
    if (videoRef.current) videoRef.current.play();
  };

  const handleAdTimeUpdate = () => {
    if (!adVideoRef.current || !currentAd) return;
    setAdTimeRemaining(Math.max(0, Math.ceil(currentAd.duration_seconds - adVideoRef.current.currentTime)));
  };

  const togglePlay = () => {
    if (!videoRef.current || !hasVideo || playingAd) return;
    if (playing) {
      videoRef.current.pause();
      if (onProgressUpdate && videoRef.current.duration) onProgressUpdate(videoRef.current.currentTime, videoRef.current.duration);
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
    if (!videoRef.current || playingAd) return;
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
    if (!videoRef.current || playingAd) return;
    videoRef.current.currentTime = Math.max(0, Math.min(videoRef.current.duration, videoRef.current.currentTime + seconds));
  };

  const changeSpeed = (speed: number) => {
    if (!videoRef.current) return;
    videoRef.current.playbackRate = speed;
    setPlaybackSpeed(speed);
    setSettingsTab("main");
  };

  const adMarkers = showAds && duration > 0
    ? ads.map((ad) => ({ id: ad.id, position: (ad.trigger_at_seconds / duration) * 100, played: playedAdIds.has(ad.id) }))
    : [];

  return (
    <div
      ref={containerRef}
      className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden group ring-1 ring-white/5 shadow-[0_8px_40px_hsl(0_0%_0%/0.6)]"
      onMouseMove={scheduleHide}
      onMouseLeave={() => { if (playing && !playingAd) { setShowControls(false); setShowSettings(false); } }}
    >
      {/* Main video element */}
      {hasVideo ? (
        <video
          ref={videoRef}
          poster={thumbnail}
          className={`w-full h-full object-contain bg-black ${playingAd ? "hidden" : ""}`}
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

      {/* Ad video overlay */}
      {playingAd && currentAd && (
        <div className="absolute inset-0 z-30 bg-black">
          <video
            ref={adVideoRef}
            src={currentAd.video_url}
            className="w-full h-full object-contain"
            autoPlay
            onTimeUpdate={handleAdTimeUpdate}
            onEnded={handleAdEnded}
            onError={handleAdEnded}
            playsInline
          />
          <div className="absolute top-4 right-4 z-40 flex items-center gap-2">
            <div className="px-3 py-1.5 rounded-lg bg-yellow-500 text-black text-xs font-bold flex items-center gap-1.5">
              AD · {adTimeRemaining}s
            </div>
          </div>
          {currentAd.title && (
            <div className="absolute bottom-4 left-4 z-40">
              <p className="text-xs text-white/70">{currentAd.title}</p>
            </div>
          )}
        </div>
      )}

      {/* Dark overlay */}
      {!playingAd && (
        <div className={`absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/40 transition-opacity duration-300 ${showControls ? "opacity-100" : "opacity-0"} pointer-events-none`} />
      )}

      {/* Loading spinner */}
      {loading && !playingAd && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <Loader2 size={40} className="animate-spin text-primary" />
        </div>
      )}

      {/* Top bar */}
      {!playingAd && (
        <div className={`absolute top-0 left-0 right-0 p-4 flex items-center gap-4 transition-opacity duration-300 z-10 ${showControls ? "opacity-100" : "opacity-0"}`}>
          <Link to={`/anime/${animeSlug}`} className="p-2 rounded-xl bg-background/30 backdrop-blur-xl border border-border/20 text-foreground hover:bg-background/50 transition-all shadow-lg">
            <ChevronLeft size={20} />
          </Link>
          <div>
            <p className="text-xs text-white/70">{animeTitle}</p>
            <p className="text-sm font-semibold text-white">E{episodeNumber} - {episodeTitle}</p>
          </div>
        </div>
      )}

      {/* Center play button */}
      {!loading && !playingAd && (
        <button onClick={togglePlay} className="absolute inset-0 flex items-center justify-center z-[5]">
          <div className={`p-5 rounded-2xl bg-white/10 backdrop-blur-2xl border border-white/15 text-white shadow-[0_8px_32px_hsl(0_0%_0%/0.5)] transition-all duration-300 ${showControls && !playing ? "scale-100 opacity-100" : playing && showControls ? "scale-90 opacity-60" : "scale-90 opacity-0"}`}>
            {playing ? <Pause size={32} /> : <Play size={32} fill="currentColor" />}
          </div>
        </button>
      )}

      {/* Skip Intro Button */}
      <AnimatePresence>
        {!playingAd && playing && skipIntroStart != null && skipIntroEnd != null && skipIntroEnd > skipIntroStart &&
         currentTime >= skipIntroStart && currentTime < skipIntroEnd && (
          <motion.button
            key="skip-intro"
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40 }}
            transition={{ type: "spring", stiffness: 300, damping: 25 }}
            onClick={() => {
              if (videoRef.current) {
                videoRef.current.currentTime = skipIntroEnd;
              }
            }}
            className="absolute bottom-24 right-6 z-20 flex items-center gap-2.5 px-5 py-2.5 rounded-xl bg-white/10 backdrop-blur-2xl border border-white/20 text-white font-semibold text-sm shadow-[0_8px_32px_hsl(0_0%_0%/0.4),inset_0_1px_0_hsl(0_0%_100%/0.1)] hover:bg-white/20 hover:border-white/30 hover:shadow-[0_8px_32px_hsl(265_85%_58%/0.3)] transition-all duration-300 group/skip"
          >
            <SkipForward size={16} className="group-hover/skip:text-primary transition-colors" />
            Skip Intro
            <span className="text-[10px] text-white/50 font-normal ml-1">
              {Math.ceil(skipIntroEnd - currentTime)}s
            </span>
          </motion.button>
        )}
      </AnimatePresence>


      <AnimatePresence>
        {showSettings && !playingAd && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="absolute bottom-20 right-4 z-20 w-52 bg-background/80 backdrop-blur-2xl rounded-2xl border border-border/30 shadow-[0_16px_64px_hsl(0_0%_0%/0.6)] overflow-hidden"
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
                {qualityLevels.map((q) => (
                  <button
                    key={q.label + q.index}
                    onClick={() => switchQuality(q.label, q.index)}
                    className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-foreground hover:bg-secondary/60 transition-colors"
                  >
                    <span>{q.label}</span>
                    {(selectedQuality === q.label || (q.index === -1 && selectedQuality.startsWith("Auto"))) && (
                      <Check size={14} className="text-primary" />
                    )}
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
      {!playingAd && (
        <div className={`absolute bottom-0 left-0 right-0 transition-opacity duration-300 z-10 ${showControls ? "opacity-100" : "opacity-0"}`}>
          {/* Glass backdrop for controls */}
          <div className="bg-gradient-to-t from-black/90 via-black/50 to-transparent pt-12 pb-4 px-4 backdrop-blur-[2px]">
            {/* Progress bar */}
            <div className="w-full h-1.5 bg-white/15 rounded-full mb-4 cursor-pointer group/progress relative" onClick={handleSeek}>
              <div className="absolute inset-y-0 left-0 rounded-full bg-white/10 transition-all" style={{ width: `${buffered}%` }} />
              <div className="relative h-full rounded-full bg-gradient-to-r from-primary to-accent transition-all" style={{ width: `${progress}%` }}>
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-primary border-2 border-white shadow-[0_0_12px_hsl(265_85%_58%/0.5)] opacity-0 group-hover/progress:opacity-100 scale-75 group-hover/progress:scale-100 transition-all" />
              </div>
              {/* Skip intro marker on progress bar */}
              {skipIntroStart != null && skipIntroEnd != null && duration > 0 && (
                <div
                  className="absolute top-1/2 -translate-y-1/2 h-3 rounded-sm bg-primary/30 border border-primary/40 z-[1]"
                  style={{
                    left: `${(skipIntroStart / duration) * 100}%`,
                    width: `${((skipIntroEnd - skipIntroStart) / duration) * 100}%`,
                  }}
                  title="Intro"
                />
              )}
              {adMarkers.map((marker) => (
                <div key={marker.id} className="absolute top-1/2 -translate-y-1/2 z-10" style={{ left: `${marker.position}%` }} title="Ad break">
                  <div className={`w-2.5 h-2.5 rounded-full shadow-md border border-black/20 ${marker.played ? "bg-yellow-500/40" : "bg-yellow-400"}`} />
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button onClick={togglePlay} className="p-2 rounded-lg text-white hover:text-primary hover:bg-white/10 transition-all">
                  {playing ? <Pause size={20} /> : <Play size={20} fill="currentColor" />}
                </button>
                <button onClick={() => skip(-10)} className="p-2 rounded-lg text-white/80 hover:text-primary hover:bg-white/10 transition-all">
                  <SkipBack size={16} />
                </button>
                <button onClick={() => skip(10)} className="p-2 rounded-lg text-white/80 hover:text-primary hover:bg-white/10 transition-all">
                  <SkipForward size={16} />
                </button>
                <div className="flex items-center gap-1.5 ml-1">
                  <button onClick={toggleMute} className="p-2 rounded-lg text-white/80 hover:text-primary hover:bg-white/10 transition-all">
                    {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
                  </button>
                  <div className="w-16 h-1 bg-white/15 rounded-full cursor-pointer hidden sm:block group/vol" onClick={handleVolumeChange}>
                    <div className="h-full rounded-full bg-white/80 transition-all group-hover/vol:bg-primary" style={{ width: `${muted ? 0 : volume * 100}%` }} />
                  </div>
                </div>
                <span className="text-[11px] text-white/50 font-medium ml-2 tabular-nums">
                  {hasVideo ? `${formatTime(currentTime)} / ${formatTime(duration)}` : "0:00 / 0:00"}
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => { setShowSettings(!showSettings); setSettingsTab("main"); }}
                  className={`p-2 rounded-lg transition-all ${showSettings ? "text-primary bg-white/10" : "text-white/80 hover:text-primary hover:bg-white/10"}`}
                >
                  <Settings size={16} />
                </button>
                <button onClick={toggleFullscreen} className="p-2 rounded-lg text-white/80 hover:text-primary hover:bg-white/10 transition-all">
                  {isFullscreen ? <Minimize size={16} /> : <Maximize size={16} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
