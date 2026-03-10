import { useParams, Link, useNavigate } from "react-router-dom";
import { Star, Play, Plus, Check, Calendar, Globe, Shield, Loader2 } from "lucide-react";
import StarRating from "@/components/StarRating";
import { motion } from "framer-motion";
import EpisodeList from "@/components/EpisodeList";
import Footer from "@/components/Footer";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useWatchlist } from "@/hooks/useWatchlist";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";

const AnimePage = () => {
  const { id } = useParams<{ id: string }>();
  const [activeSeason, setActiveSeason] = useState(0);
  const { user } = useAuth();
  const navigate = useNavigate();
  const { addToWatchlist, removeFromWatchlist, isInWatchlist } = useWatchlist();

  // Fetch anime details from DB
  const { data: anime, isLoading } = useQuery({
    queryKey: ["anime_detail", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("anime_series")
        .select("*")
        .eq("slug", id!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!id,
  });

  // Fetch seasons
  const { data: seasons = [] } = useQuery({
    queryKey: ["anime_seasons", anime?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("anime_seasons")
        .select("*")
        .eq("anime_id", anime!.id)
        .order("season_number");
      if (error) throw error;
      return data;
    },
    enabled: !!anime?.id,
  });

  // Fetch episodes for active season
  const activeSznId = seasons[activeSeason]?.id;
  const { data: episodes = [] } = useQuery({
    queryKey: ["anime_episodes", activeSznId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("anime_episodes")
        .select("*")
        .eq("season_id", activeSznId!)
        .order("episode_number");
      if (error) throw error;
      return data;
    },
    enabled: !!activeSznId,
  });

  const inList = anime?.id ? isInWatchlist(anime.id) : false;

  if (isLoading) {
    return (
      <main className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </main>
    );
  }

  if (!anime) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background pt-16">
        <p className="text-muted-foreground">Anime not found.</p>
      </div>
    );
  }

  const firstEpisode = episodes[0];
  const watchLink = firstEpisode && activeSznId
    ? `/watch/${anime.slug}/${activeSznId}/${firstEpisode.id}`
    : null;

  return (
    <main className="min-h-screen bg-background pt-16">
      {/* Hero section */}
      <div className="relative h-[50vh] min-h-[350px]">
        {anime.poster_url ? (
          <img src={anime.poster_url} alt={anime.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-secondary" />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/40" />
      </div>

      <div className="container mx-auto px-4 -mt-48 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col md:flex-row gap-8"
        >
          {/* Poster */}
          <div className="w-48 md:w-56 flex-shrink-0">
            {anime.poster_url ? (
              <img src={anime.poster_url} alt={anime.title} className="w-full aspect-[3/4] rounded-xl object-cover card-shadow" />
            ) : (
              <div className="w-full aspect-[3/4] rounded-xl bg-secondary flex items-center justify-center card-shadow">
                <Play size={32} className="text-muted-foreground" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-3 mb-2 flex-wrap">
              {anime.status && (
                <span className="px-2 py-0.5 rounded-md bg-primary text-primary-foreground text-[10px] font-bold uppercase tracking-wider">
                  {anime.status}
                </span>
              )}
              {anime.rating && (
                <span className="text-xs text-muted-foreground border border-border px-2 py-0.5 rounded">
                  {anime.rating}
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl md:text-4xl font-bold text-foreground">{anime.title}</h1>
            {anime.japanese_title && (
              <p className="text-sm text-muted-foreground mt-1">{anime.japanese_title}</p>
            )}

            <div className="flex items-center gap-4 mt-4 flex-wrap">
              {anime.score && (
                <div className="flex items-center gap-1">
                  <Star size={16} className="text-primary fill-primary" />
                  <span className="font-bold text-foreground">{anime.score}</span>
                </div>
              )}
              {anime.year && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Calendar size={12} /> {anime.year}
                </span>
              )}
              {anime.studio && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Shield size={12} /> {anime.studio}
                </span>
              )}
              {anime.languages && anime.languages.length > 0 && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Globe size={12} /> {anime.languages.join(", ")}
                </span>
              )}
            </div>

            {anime.genres && anime.genres.length > 0 && (
              <div className="flex gap-2 mt-4 flex-wrap">
                {anime.genres.map((g) => (
                  <span key={g} className="text-xs px-3 py-1 rounded-full bg-secondary text-secondary-foreground">
                    {g}
                  </span>
                ))}
              </div>
            )}

            {anime.description && (
              <p className="text-sm text-muted-foreground mt-6 max-w-2xl leading-relaxed">{anime.description}</p>
            )}

            <div className="flex gap-3 mt-6 flex-wrap">
              {watchLink && (
                <Link
                  to={watchLink}
                  className="flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity glow-primary"
                >
                  <Play size={18} fill="currentColor" />
                  Start Watching
                </Link>
              )}
              <button
                onClick={() => {
                  if (!user) {
                    toast.error("Please log in to add to your watchlist");
                    navigate("/login");
                    return;
                  }
                  if (inList) {
                    removeFromWatchlist.mutate(anime.id, {
                      onSuccess: () => toast.success("Removed from watchlist"),
                      onError: (e) => toast.error(e.message),
                    });
                  } else {
                    addToWatchlist.mutate(anime.id, {
                      onSuccess: () => toast.success("Added to watchlist!"),
                      onError: (e) => toast.error(e.message),
                    });
                  }
                }}
                disabled={addToWatchlist.isPending || removeFromWatchlist.isPending}
                className={`flex items-center gap-2 px-6 py-3 rounded-xl font-semibold transition-colors ${
                  inList
                    ? "bg-primary/20 text-primary border border-primary/30 hover:bg-primary/30"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                {addToWatchlist.isPending || removeFromWatchlist.isPending ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : inList ? (
                  <Check size={18} />
                ) : (
                  <Plus size={18} />
                )}
                {inList ? "In Watchlist" : "Add to List"}
              </button>
            </div>
          </div>
        </motion.div>

        {/* Episodes */}
        {seasons.length > 0 && (
          <div className="mt-12">
            <div className="flex items-center gap-4 mb-6">
              <h2 className="font-display text-xl font-bold text-foreground">Episodes</h2>
              {seasons.length > 1 && (
                <div className="flex gap-2">
                  {seasons.map((s, i) => (
                    <button
                      key={s.id}
                      onClick={() => setActiveSeason(i)}
                      className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        i === activeSeason
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                      }`}
                    >
                      Season {s.season_number}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <EpisodeList
              episodes={episodes}
              animeSlug={anime.slug}
              seasonId={activeSznId || ""}
            />
          </div>
        )}
      </div>

      <Footer />
    </main>
  );
};

export default AnimePage;
