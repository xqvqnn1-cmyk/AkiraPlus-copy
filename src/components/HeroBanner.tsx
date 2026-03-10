import { Link } from "react-router-dom";
import { Play, Plus, Check, Star, Info } from "lucide-react";
import { motion } from "framer-motion";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import heroBanner from "@/assets/hero-banner.jpg";
import { featuredAnime as fallbackAnime } from "@/data/animeData";
import { useWatchlist } from "@/hooks/useWatchlist";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

const HeroBanner = () => {
  const { user } = useAuth();
  const { addToWatchlist, removeFromWatchlist, isInWatchlist } = useWatchlist();
  const { data: dbFeatured } = useQuery({
    queryKey: ["featured_anime"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("anime_series")
        .select("*")
        .eq("featured", true)
        .order("score", { ascending: false, nullsFirst: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const anime = dbFeatured
    ? {
        id: dbFeatured.slug,
        title: dbFeatured.title,
        japaneseTitle: dbFeatured.japanese_title || "",
        description: dbFeatured.description || "",
        score: dbFeatured.score || 0,
        rating: dbFeatured.rating || "TV-PG",
        genres: dbFeatured.genres || [],
        poster_url: dbFeatured.poster_url,
      }
    : {
        id: fallbackAnime.id,
        title: fallbackAnime.title,
        japaneseTitle: fallbackAnime.japaneseTitle,
        description: fallbackAnime.description,
        score: fallbackAnime.score,
        rating: fallbackAnime.rating,
        genres: fallbackAnime.genres,
        poster_url: null,
      };

  const bgImage = anime.poster_url || heroBanner;

  return (
    <section className="relative w-full h-[85vh] min-h-[500px] overflow-hidden">
      <div className="absolute inset-0">
        <img src={bgImage} alt="Featured anime" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/30" />
      </div>

      <div className="relative container mx-auto h-full flex items-end pb-20 px-4">
        <div className="max-w-2xl">
          <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <div className="flex items-center gap-3 mb-4">
              <span className="px-3 py-1 rounded-md bg-primary text-primary-foreground text-xs font-bold uppercase tracking-wider">Featured</span>
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Star size={14} className="text-primary fill-primary" />
                <span className="font-semibold text-foreground">{anime.score}</span>
              </div>
              <span className="text-xs text-muted-foreground px-2 py-0.5 rounded border border-border">{anime.rating}</span>
            </div>

            <h1 className="font-display text-4xl md:text-6xl font-bold text-foreground mb-2 leading-tight">{anime.title}</h1>
            {anime.japaneseTitle && <p className="text-sm text-muted-foreground font-medium mb-4">{anime.japaneseTitle}</p>}
            <p className="text-muted-foreground text-sm md:text-base line-clamp-3 mb-8 max-w-lg">{anime.description}</p>

            <div className="flex items-center gap-3 flex-wrap">
              <Link to={`/anime/${anime.id}`} className="flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity glow-primary">
                <Play size={18} fill="currentColor" /> Start Watching
              </Link>
              <Link to={`/anime/${anime.id}`} className="flex items-center gap-2 px-6 py-3 rounded-xl bg-secondary text-secondary-foreground font-semibold hover:bg-secondary/80 transition-colors">
                <Info size={18} /> Details
              </Link>
              <button
                onClick={() => {
                  if (!user) { toast.error("Sign in to add to your list"); return; }
                  const animeDbId = dbFeatured?.id;
                  if (!animeDbId) return;
                  if (isInWatchlist(animeDbId)) {
                    removeFromWatchlist.mutate(animeDbId, { onSuccess: () => toast.success("Removed from list") });
                  } else {
                    addToWatchlist.mutate(animeDbId, { onSuccess: () => toast.success("Added to list!") });
                  }
                }}
                className={`flex items-center gap-2 p-3 rounded-xl transition-colors ${
                  dbFeatured && isInWatchlist(dbFeatured.id)
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                {dbFeatured && isInWatchlist(dbFeatured.id) ? <Check size={18} /> : <Plus size={18} />}
              </button>
            </div>

            <div className="flex items-center gap-4 mt-6">
              {anime.genres.map((genre) => (
                <span key={genre} className="text-xs text-muted-foreground">{genre}</span>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroBanner;
