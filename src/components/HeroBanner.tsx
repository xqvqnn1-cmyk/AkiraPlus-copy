import { Link } from "react-router-dom";
import { Play, Plus, Check, Star, Info } from "lucide-react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { useI18n } from "@/hooks/useI18n";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import heroBanner from "@/assets/hero-banner.jpg";
import { featuredAnime as fallbackAnime } from "@/data/animeData";
import { useWatchlist } from "@/hooks/useWatchlist";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "sonner";

const HeroBanner = () => {
  const { user } = useAuth();
  const { t } = useI18n();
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

  const sectionRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const imgY = useTransform(scrollYProgress, [0, 1], ["0%", "25%"]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);
  const contentY = useTransform(scrollYProgress, [0, 0.5], [0, -60]);

  const bgImage = anime.poster_url || heroBanner;

  return (
    <section ref={sectionRef} className="relative w-full h-[90vh] min-h-[550px] overflow-hidden">
      <motion.div className="absolute inset-0" style={{ y: imgY }}>
        <img src={bgImage} alt="Featured anime" className="w-full h-[120%] object-cover" />
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/10 to-background/40" />
        <div className="absolute bottom-0 left-0 right-0 h-40 bg-gradient-to-t from-background to-transparent" />
      </motion.div>

      <motion.div className="relative container mx-auto h-full flex items-end pb-24 px-4" style={{ opacity: contentOpacity, y: contentY }}>
        <div className="max-w-2xl">
          <motion.div initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: "easeOut" }}>
            <div className="flex items-center gap-3 mb-5">
              <span className="px-3 py-1 rounded-lg bg-primary/90 text-primary-foreground text-[10px] font-bold uppercase tracking-widest backdrop-blur-sm">{t("featured")}</span>
              <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-card/60 backdrop-blur-sm border border-border/30">
                <Star size={12} className="text-primary fill-primary" />
                <span className="text-xs font-bold text-foreground">{anime.score}</span>
              </div>
              <span className="text-[10px] text-muted-foreground px-2 py-1 rounded-lg bg-card/40 backdrop-blur-sm border border-border/30 font-medium">{anime.rating}</span>
            </div>

            <h1 className="font-display text-5xl md:text-7xl font-bold text-foreground mb-3 leading-[0.95] tracking-tight">{anime.title}</h1>
            {anime.japaneseTitle && <p className="text-sm text-muted-foreground/70 font-medium mb-5 tracking-wide">{anime.japaneseTitle}</p>}
            <p className="text-muted-foreground text-sm md:text-base line-clamp-3 mb-8 max-w-lg leading-relaxed">{anime.description}</p>

            <div className="flex items-center gap-3 flex-wrap">
              <Link to={`/anime/${anime.id}`} className="flex items-center gap-2.5 px-7 py-3.5 rounded-2xl bg-primary text-primary-foreground font-bold hover:opacity-90 transition-all glow-primary text-sm">
                <Play size={16} fill="currentColor" /> {t("startWatching")}
              </Link>
              <Link to={`/anime/${anime.id}`} className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-card/60 backdrop-blur-sm text-foreground font-semibold hover:bg-card/80 transition-all border border-border/40 text-sm">
                <Info size={16} /> {t("details")}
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
                className={`flex items-center gap-2 p-3.5 rounded-2xl transition-all border ${
                  dbFeatured && isInWatchlist(dbFeatured.id)
                    ? "bg-primary/20 text-primary border-primary/30"
                    : "bg-card/60 backdrop-blur-sm text-foreground border-border/40 hover:bg-card/80"
                }`}
              >
                {dbFeatured && isInWatchlist(dbFeatured.id) ? <Check size={16} /> : <Plus size={16} />}
              </button>
            </div>

            <div className="flex items-center gap-3 mt-7">
              {anime.genres.map((genre, i) => (
                <span key={genre} className="text-xs text-muted-foreground/60 font-medium">
                  {i > 0 && <span className="mr-3">·</span>}{genre}
                </span>
              ))}
            </div>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
};

export default HeroBanner;
