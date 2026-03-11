import HeroBanner from "@/components/HeroBanner";
import ContinueWatching from "@/components/ContinueWatching";
import AdBanner from "@/components/AdBanner";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Play, ChevronRight, Flame, Sparkles, Trophy } from "lucide-react";
import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";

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

const DbAnimeCard = ({ anime, index }: { anime: DbAnime; index: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.05, duration: 0.4 }}
  >
    <Link to={`/anime/${anime.slug}`} className="group block anime-card-hover">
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
      </div>
      <div className="mt-3 px-1">
        <h3 className="font-semibold text-sm text-foreground line-clamp-2 group-hover:text-primary transition-colors">{anime.title}</h3>
        <p className="text-xs text-muted-foreground mt-1">
          {(anime.genres || []).slice(0, 2).join(" · ")}{anime.year ? ` · ${anime.year}` : ""}
        </p>
      </div>
    </Link>
  </motion.div>
);

const DbAnimeRow = ({ title, icon, anime, isLoading }: { title: string; icon?: React.ReactNode; anime: DbAnime[]; isLoading: boolean }) => (
  <section className="py-8">
    <div className="container mx-auto px-4">
      <div className="flex items-center justify-between mb-6">
        <h2 className="font-display text-xl md:text-2xl font-bold text-foreground flex items-center gap-2">
          {icon} {title}
        </h2>
        <Link to="/browse" className="flex items-center gap-1 text-sm text-primary hover:text-primary/80 transition-colors font-medium">
          View All <ChevronRight size={16} />
        </Link>
      </div>
      {isLoading ? (
        <div className="flex justify-center py-8"><Loader2 className="animate-spin text-primary" size={24} /></div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 md:gap-6">
          {anime.map((a, i) => <DbAnimeCard key={a.id} anime={a} index={i} />)}
        </div>
      )}
    </div>
  </section>
);

const Index = () => {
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

  // Popular = most watched by users (aggregated from watch_history)
  const { data: popularIds = [] } = useQuery({
    queryKey: ["popular_anime_ids"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("watch_history")
        .select("anime_id");
      if (error) throw error;
      // Count occurrences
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
      <div className="-mt-16 relative z-10">
        <ContinueWatching />
        <div className="container mx-auto px-4 py-4">
          <AdBanner />
        </div>
        <DbAnimeRow title="Popular" icon={<Flame size={22} className="text-orange-500" />} anime={popular} isLoading={isLoading} />
        <DbAnimeRow title="New Releases" icon={<Sparkles size={22} className="text-primary" />} anime={newReleases} isLoading={isLoading} />
        <DbAnimeRow title="Completed Series" icon={<Trophy size={22} className="text-yellow-500" />} anime={completed} isLoading={isLoading} />
      </div>
      <Footer />
    </main>
  );
};

export default Index;
