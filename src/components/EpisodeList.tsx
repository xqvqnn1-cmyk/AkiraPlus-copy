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
    <div className="flex flex-col gap-2">
      {episodes.map((ep) => {
        const isCurrent = ep.id === currentEpisodeId;
        return (
          <Link
            key={ep.id}
            to={`/watch/${animeSlug}/${seasonId}/${ep.id}`}
            className={`flex gap-4 p-3 rounded-xl transition-colors group ${
              isCurrent
                ? "bg-primary/10 border border-primary/30"
                : "hover:bg-secondary"
            }`}
          >
            <div className="relative w-36 aspect-video rounded-lg overflow-hidden flex-shrink-0 bg-secondary">
              {ep.thumbnail_url ? (
                <img src={ep.thumbnail_url} alt={ep.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <Play size={16} className="text-muted-foreground" />
                </div>
              )}
              <div className="absolute inset-0 flex items-center justify-center bg-background/40 opacity-0 group-hover:opacity-100 transition-opacity">
                <Play size={20} className="text-primary-foreground" fill="currentColor" />
              </div>
              {isCurrent && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary" />
              )}
            </div>
            <div className="flex-1 min-w-0 py-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-primary">E{ep.episode_number}</span>
                {isCurrent && (
                  <span className="text-[10px] font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                    NOW PLAYING
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-foreground mt-0.5 line-clamp-2">{ep.title}</p>
              <div className="flex items-center gap-3 mt-1.5">
                {ep.duration_minutes && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock size={10} /> {ep.duration_minutes}m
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
