import { Link } from "react-router-dom";
import { Play, Clock } from "lucide-react";

interface Episode {
  id: string;
  episode_number: number;
  title: string;
  description?: string | null;
  duration_minutes?: number | null;
  duration_seconds?: number | null;
  thumbnail_url?: string | null;
}

const formatDuration = (ep: Episode) => {
  if (ep.duration_seconds && ep.duration_seconds > 0) {
    const m = Math.floor(ep.duration_seconds / 60);
    const s = ep.duration_seconds % 60;
    return s > 0 ? `${m}m ${s.toString().padStart(2, "0")}s` : `${m}m`;
  }
  if (ep.duration_minutes) return `${ep.duration_minutes}m`;
  return null;
};

interface EpisodeListProps {
  episodes: Episode[];
  animeSlug: string;
  seasonId: string;
  currentEpisodeId?: string;
}

const EpisodeList = ({ episodes, animeSlug, seasonId, currentEpisodeId }: EpisodeListProps) => {
  if (episodes.length === 0) {
    return <p className="text-muted-foreground text-sm py-4">No episodes yet.</p>;
  }

  return (
    <div className="flex flex-col gap-2.5">
      {episodes.map((ep) => {
        const isCurrent = ep.id === currentEpisodeId;
        return (
          <Link
            key={ep.id}
            to={`/watch/${animeSlug}/${seasonId}/${ep.id}`}
            className={`flex gap-4 p-3 rounded-xl transition-all duration-300 group backdrop-blur-md ${
              isCurrent
                ? "bg-primary/15 border border-primary/40 shadow-[0_0_20px_hsl(265_85%_58%/0.12)]"
                : "bg-card/40 border border-border/30 hover:bg-card/70 hover:border-border/50 hover:shadow-[0_4px_20px_hsl(0_0%_0%/0.3)]"
            }`}
          >
            <div className="relative w-36 aspect-video rounded-lg overflow-hidden flex-shrink-0 bg-secondary/50">
              {ep.thumbnail_url ? (
                <img src={ep.thumbnail_url} alt={ep.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-secondary/30 backdrop-blur-sm">
                  <Play size={16} className="text-muted-foreground" />
                </div>
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-background/50 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <div className="p-2 rounded-full bg-primary/90 backdrop-blur-sm">
                  <Play size={14} className="text-primary-foreground" fill="currentColor" />
                </div>
              </div>
              {isCurrent && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-primary to-accent" />
              )}
            </div>
            <div className="flex-1 min-w-0 py-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-primary">E{ep.episode_number}</span>
                {isCurrent && (
                  <span className="text-[10px] font-semibold text-primary bg-primary/15 backdrop-blur-sm px-2 py-0.5 rounded-full border border-primary/20">
                    NOW PLAYING
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-foreground mt-0.5 line-clamp-2">{ep.title}</p>
              <div className="flex items-center gap-3 mt-1.5">
                {formatDuration(ep) && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock size={10} /> {formatDuration(ep)}
                  </span>
                )}
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
};

export default EpisodeList;
