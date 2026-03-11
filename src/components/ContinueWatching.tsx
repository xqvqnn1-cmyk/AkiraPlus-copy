import { Link } from "react-router-dom";
import { Play, ChevronRight, RotateCcw } from "lucide-react";
import { motion } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Progress } from "@/components/ui/progress";

interface WatchHistoryItem {
  anime_id: string;
  season_id: string;
  episode_id: string;
  progress_seconds: number;
  duration_seconds: number;
  watched_at: string;
  anime_title: string;
  anime_poster: string | null;
  anime_slug: string;
  episode_title: string;
  episode_number: number;
  season_number: number;
}

const COMPLETION_THRESHOLD = 0.9; // 90% = completed

const ContinueWatching = () => {
  const { user } = useAuth();

  const { data: allItems = [], isLoading } = useQuery({
    queryKey: ["continue_watching", user?.id],
    queryFn: async () => {
      if (!user) return [];

      const { data: history, error } = await supabase
        .from("watch_history")
        .select("*")
        .eq("user_id", user.id)
        .order("watched_at", { ascending: false })
        .limit(20);

      if (error) throw error;
      if (!history || history.length === 0) return [];

      const seen = new Set<string>();
      const unique = history.filter((h) => {
        if (seen.has(h.anime_id)) return false;
        seen.add(h.anime_id);
        return true;
      });

      const animeIds = unique.map((h) => h.anime_id);
      const episodeIds = unique.map((h) => h.episode_id);
      const seasonIds = unique.map((h) => h.season_id);

      const [animeRes, episodeRes, seasonRes] = await Promise.all([
        supabase.from("anime_series").select("id, title, poster_url, slug").in("id", animeIds),
        supabase.from("anime_episodes").select("id, title, episode_number").in("id", episodeIds),
        supabase.from("anime_seasons").select("id, season_number").in("id", seasonIds),
      ]);

      const animeMap = Object.fromEntries((animeRes.data || []).map((a) => [a.id, a]));
      const episodeMap = Object.fromEntries((episodeRes.data || []).map((e) => [e.id, e]));
      const seasonMap = Object.fromEntries((seasonRes.data || []).map((s) => [s.id, s]));

      return unique
        .map((h): WatchHistoryItem | null => {
          const anime = animeMap[h.anime_id];
          const episode = episodeMap[h.episode_id];
          const season = seasonMap[h.season_id];
          if (!anime) return null;
          return {
            anime_id: h.anime_id,
            season_id: h.season_id,
            episode_id: h.episode_id,
            progress_seconds: h.progress_seconds,
            duration_seconds: h.duration_seconds,
            watched_at: h.watched_at,
            anime_title: anime.title,
            anime_poster: anime.poster_url,
            anime_slug: anime.slug,
            episode_title: episode?.title || "Unknown Episode",
            episode_number: episode?.episode_number || 1,
            season_number: season?.season_number || 1,
          };
        })
        .filter(Boolean) as WatchHistoryItem[];
    },
    enabled: !!user,
  });

  if (!user || isLoading || allItems.length === 0) return null;

  const continueItems = allItems.filter(
    (item) => item.duration_seconds > 0 && item.progress_seconds / item.duration_seconds < COMPLETION_THRESHOLD
  );
  const watchAgainItems = allItems.filter(
    (item) => item.duration_seconds > 0 && item.progress_seconds / item.duration_seconds >= COMPLETION_THRESHOLD
  );

  const formatTime = (seconds: number) => {
    if (!seconds || seconds <= 0) return "0:00";
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    if (h > 0) return `${h}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const renderRow = (items: WatchHistoryItem[], title: string, icon: React.ReactNode, isWatchAgain = false) => {
    if (items.length === 0) return null;
    return (
      <section className="py-6">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-display text-xl md:text-2xl font-bold text-foreground flex items-center gap-2">
              {icon} {title}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {items.slice(0, 8).map((item, i) => {
              const progress = item.duration_seconds > 0
                ? Math.round((item.progress_seconds / item.duration_seconds) * 100)
                : 0;

              return (
                <motion.div
                  key={item.anime_id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.4 }}
                >
                  <Link
                    to={`/watch/${item.anime_slug}/${item.season_id}/${item.episode_id}`}
                    className="group flex gap-3 p-3 rounded-xl bg-card border border-border hover:border-primary/30 transition-colors"
                  >
                    <div className="relative w-16 h-22 flex-shrink-0 rounded-lg overflow-hidden">
                      {item.anime_poster ? (
                        <img src={item.anime_poster} alt={item.anime_title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-secondary flex items-center justify-center">
                          <Play size={16} className="text-muted-foreground" />
                        </div>
                      )}
                      <div className="absolute inset-0 flex items-center justify-center bg-background/40 opacity-0 group-hover:opacity-100 transition-opacity">
                        {isWatchAgain ? (
                          <RotateCcw size={16} className="text-primary" />
                        ) : (
                          <Play size={18} className="text-primary fill-primary" />
                        )}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-center">
                      <h3 className="font-semibold text-sm text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                        {item.anime_title}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        S{item.season_number} · E{item.episode_number}
                      </p>
                      {isWatchAgain ? (
                        <span className="text-xs text-primary font-medium mt-2 flex items-center gap-1">
                          <RotateCcw size={10} /> Watch Again
                        </span>
                      ) : (
                        <div className="mt-2 flex items-center gap-2">
                          <Progress value={progress} className="h-1.5 flex-1" />
                          <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                            {formatTime(item.progress_seconds)} / {formatTime(item.duration_seconds)}
                          </span>
                        </div>
                      )}
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>
    );
  };

  return (
    <>
      {renderRow(continueItems, "Continue Watching", <Play size={20} className="text-primary fill-primary" />)}
      {renderRow(watchAgainItems, "Watch Again", <RotateCcw size={20} className="text-primary" />, true)}
    </>
  );
};

export default ContinueWatching;
