import { Link } from "react-router-dom";
import { Play, Clock } from "lucide-react";
import type { Episode } from "@/data/animeData";

interface EpisodeListProps {
  episodes: Episode[];
  animeId: string;
  seasonId: string;
  currentEpisodeId?: string;
}

const EpisodeList = ({ episodes, animeId, seasonId, currentEpisodeId }: EpisodeListProps) => {
  return (
    <div className="flex flex-col gap-2">
      {episodes.map((ep) => {
        const isCurrent = ep.id === currentEpisodeId;
        return (
          <Link
            key={ep.id}
            to={`/watch/${animeId}/${seasonId}/${ep.id}`}
            className={`flex gap-4 p-3 rounded-xl transition-colors group ${
              isCurrent
                ? "bg-primary/10 border border-primary/30"
                : "hover:bg-secondary"
            }`}
          >
            <div className="relative w-36 aspect-video rounded-lg overflow-hidden flex-shrink-0">
              <img src={ep.thumbnail} alt={ep.title} className="w-full h-full object-cover" />
              <div className="absolute inset-0 flex items-center justify-center bg-background/40 opacity-0 group-hover:opacity-100 transition-opacity">
                <Play size={20} className="text-primary-foreground" fill="currentColor" />
              </div>
              {isCurrent && (
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-primary" />
              )}
            </div>
            <div className="flex-1 min-w-0 py-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-primary">E{ep.number}</span>
                {isCurrent && (
                  <span className="text-[10px] font-semibold text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                    NOW PLAYING
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-foreground mt-0.5 line-clamp-2">{ep.title}</p>
              <div className="flex items-center gap-3 mt-1.5">
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock size={10} /> {ep.duration}
                </span>
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
};

export default EpisodeList;
