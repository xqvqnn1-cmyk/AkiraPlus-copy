import { BookmarkPlus, Star, Play, Trash2, Loader2 } from "lucide-react";
import { motion } from "framer-motion";
import Footer from "@/components/Footer";
import { useWatchlist } from "@/hooks/useWatchlist";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

const WatchlistPage = () => {
  const { user } = useAuth();
  const { watchlist, isLoading, removeFromWatchlist } = useWatchlist();

  // Fetch anime details for all watchlist items
  const animeIds = watchlist.map((w) => w.anime_id);
  const { data: animeList = [] } = useQuery({
    queryKey: ["watchlist_anime", animeIds],
    queryFn: async () => {
      if (animeIds.length === 0) return [];
      const { data, error } = await supabase
        .from("anime_series")
        .select("id, title, slug, poster_url, score, genres, year, status")
        .in("id", animeIds);
      if (error) throw error;
      return data;
    },
    enabled: animeIds.length > 0,
  });

  // Maintain watchlist order
  const orderedAnime = watchlist
    .map((w) => animeList.find((a) => a.id === w.anime_id))
    .filter(Boolean) as typeof animeList;

  if (!user) {
    return (
      <main className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <div className="text-center">
          <BookmarkPlus size={48} className="text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground mb-4">Sign in to manage your watchlist.</p>
          <Link to="/login" className="px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold">
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background pt-20">
      <div className="container mx-auto px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-display text-3xl font-bold text-foreground mb-2">My Watchlist</h1>
          <p className="text-sm text-muted-foreground mb-8">
            {watchlist.length} anime saved
          </p>

          {isLoading ? (
            <div className="text-center py-12"><Loader2 className="animate-spin text-primary mx-auto" size={24} /></div>
          ) : orderedAnime.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 md:gap-6">
              {orderedAnime.map((anime, i) => (
                <motion.div
                  key={anime.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.4 }}
                >
                  <div className="group relative">
                    <Link to={`/anime/${anime.slug}`} className="block anime-card-hover">
                      <div className="relative aspect-[3/4] rounded-xl overflow-hidden card-shadow">
                        {anime.poster_url ? (
                          <img src={anime.poster_url} alt={anime.title} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" />
                        ) : (
                          <div className="w-full h-full bg-secondary flex items-center justify-center">
                            <Play size={24} className="text-muted-foreground" />
                          </div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
                          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold">
                            <Play size={12} fill="currentColor" /> Watch Now
                          </div>
                        </div>
                        {anime.status === "Airing" && (
                          <div className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-primary text-primary-foreground text-[10px] font-bold uppercase tracking-wider">New</div>
                        )}
                        {anime.score && (
                          <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-0.5 rounded-md bg-background/80 backdrop-blur-sm text-xs font-semibold">
                            <Star size={10} className="text-primary fill-primary" /> {anime.score}
                          </div>
                        )}
                      </div>
                      <div className="mt-3 px-1">
                        <h3 className="font-semibold text-sm text-foreground line-clamp-2 group-hover:text-primary transition-colors">{anime.title}</h3>
                        <p className="text-xs text-muted-foreground mt-1">
                          {(anime.genres || []).slice(0, 2).join(" · ")}{anime.year ? ` · ${anime.year}` : ""}
                        </p>
                      </div>
                    </Link>
                    <button
                      onClick={() => {
                        removeFromWatchlist.mutate(anime.id, {
                          onSuccess: () => toast.success("Removed from watchlist"),
                          onError: (e) => toast.error(e.message),
                        });
                      }}
                      className="absolute top-3 left-3 z-10 p-1.5 rounded-full bg-background/80 backdrop-blur-sm text-destructive opacity-0 group-hover:opacity-100 transition-opacity hover:bg-background"
                      title="Remove from watchlist"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <BookmarkPlus size={48} className="text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Your watchlist is empty. Browse anime and add your favorites!</p>
            </div>
          )}
        </motion.div>
      </div>
      <Footer />
    </main>
  );
};

export default WatchlistPage;
