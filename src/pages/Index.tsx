import HeroBanner from "@/components/HeroBanner";
import ContinueWatching from "@/components/ContinueWatching";
import AdBanner from "@/components/AdBanner";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Play, ChevronRight, Flame, Sparkles, Trophy, Loader2 } from "lucide-react";
import { motion, useInView } from "framer-motion";
import { useRef } from "react";
import { useI18n } from "@/hooks/useI18n";

type DbAnime = {
  id: string;
  title: string;
  slug: string;
  poster_url: string | null;
  genres: string[] | null;
  score: number | null;
  year: number | null;
  status: string | null;
};

const DbAnimeCard = ({ anime, index }: { anime: DbAnime; index: number }) => {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: "-40px" });

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 30, scale: 0.95 }}
      animate={isInView ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 30, scale: 0.95 }}
      transition={{ delay: index * 0.08, duration: 0.5, ease: [0.25, 0.46, 0.45, 0.94] }}
    >
      <Link to={`/anime/${anime.slug}`} className="group block anime-card-hover">
        <div className="relative aspect-[3/4] rounded-2xl overflow-hidden card-shadow">
          {anime.poster_url ? (
            <img src={anime.poster_url} alt={anime.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" loading="lazy" />
          ) : (
            <div className="w-full h-full bg-secondary flex items-center justify-center">
              <Play size={24} className="text-muted-foreground" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-400 flex items-end p-4">
            <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-primary/90 backdrop-blur-sm text-primary-foreground text-xs font-bold">
              <Play size={11} fill="currentColor" /> Watch Now
            </div>
          </div>
          {anime.status === "Airing" && (
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-primary/90 backdrop-blur-sm text-primary-foreground text-[9px] font-bold uppercase tracking-widest">New</div>
          )}
        </div>
        <div className="mt-3 px-0.5">
          <h3 className="font-semibold text-sm text-foreground line-clamp-2 group-hover:text-primary transition-colors duration-300">{anime.title}</h3>
          <p className="text-[11px] text-muted-foreground/60 mt-1 font-medium">
            {(anime.genres || []).slice(0, 2).join(" · ")}{anime.year ? ` · ${anime.year}` : ""}
          </p>
        </div>
      </Link>
    </motion.div>
  );
};

const DbAnimeRow = ({ title, icon, anime, isLoading, viewAllLabel }: { title: string; icon?: React.ReactNode; anime: DbAnime[]; isLoading: boolean; viewAllLabel: string }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, { once: true, margin: "-60px" });

  return (
  <section ref={sectionRef} className="py-10">
    <div className="container mx-auto px-4">
      <div className="flex items-center justify-between mb-7">
        <motion.h2
          initial={{ opacity: 0, x: -20 }}
          animate={isInView ? { opacity: 1, x: 0 } : { opacity: 0, x: -20 }}
          transition={{ duration: 0.5 }}
          className="font-display text-xl md:text-2xl font-bold text-foreground flex items-center gap-2.5"
        >
          {icon} {title}
        </motion.h2>
        <Link to="/browse" className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors font-semibold px-3 py-1.5 rounded-lg hover:bg-primary/10">
          {viewAllLabel} <ChevronRight size={14} />
        </Link>
      </div>
      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="animate-spin text-primary" size={24} /></div>
      ) : anime.length === 0 ? (
        <div className="text-center py-12 rounded-2xl border border-dashed border-border bg-card/30">
          <p className="text-sm text-muted-foreground/50">No anime in this category yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 md:gap-5">
          {anime.map((a, i) => <DbAnimeCard key={a.id} anime={a} index={i} />)}
        </div>
      )}
    </div>
  </section>
  );
};

const Index = () => {
  const { t } = useI18n();
  const { data: allAnime = [], isLoading } = useQuery({
    queryKey: ["home_anime"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("anime_series")
        .select("id, title, slug, poster_url, genres, score, year, status")
        .order("score", { ascending: false, nullsFirst: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: popularIds = [] } = useQuery({
    queryKey: ["popular_anime_ids"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("watch_history")
        .select("anime_id");
      if (error) throw error;
      const counts: Record<string, number> = {};
      (data || []).forEach((h) => { counts[h.anime_id] = (counts[h.anime_id] || 0) + 1; });
      return Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([id]) => id);
    },
  });

  const popular = popularIds.length > 0
    ? popularIds.map((id) => allAnime.find((a) => a.id === id)).filter(Boolean) as DbAnime[]
    : allAnime.slice(0, 6);
  const newReleases = allAnime.filter((a) => a.status === "Airing").slice(0, 6);
  const completed = allAnime.filter((a) => a.status === "Completed").slice(0, 6);

  return (
    <main className="min-h-screen bg-background">
      <HeroBanner />
      <div className="-mt-20 relative z-10">
        <ContinueWatching />
        <div className="container mx-auto px-4 py-4">
          <AdBanner />
        </div>
        <DbAnimeRow title={t("popular")} icon={<Flame size={22} className="text-orange-500" />} anime={popular} isLoading={isLoading} viewAllLabel={t("viewAll")} />
        <DbAnimeRow title={t("newReleases")} icon={<Sparkles size={22} className="text-primary" />} anime={newReleases} isLoading={isLoading} viewAllLabel={t("viewAll")} />
        <DbAnimeRow title={t("completedSeries")} icon={<Trophy size={22} className="text-yellow-500" />} anime={completed} isLoading={isLoading} viewAllLabel={t("viewAll")} />
      </div>
      <Footer />
    </main>
  );
};

export default Index;
