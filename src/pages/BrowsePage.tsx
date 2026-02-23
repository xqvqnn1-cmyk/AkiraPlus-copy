import { useState } from "react";
import { Search, Star, Play } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import Footer from "@/components/Footer";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";

const genres = ["All", "Action", "Fantasy", "Romance", "Sci-Fi", "Horror", "Comedy", "Drama", "Mecha", "Supernatural", "Adventure", "Slice of Life", "Magic"];

const BrowsePage = () => {
  const [search, setSearch] = useState("");
  const [activeGenre, setActiveGenre] = useState("All");

  const { data: animeList = [], isLoading } = useQuery({
    queryKey: ["browse_anime"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("anime_series")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = animeList.filter((a) => {
    const matchesSearch = a.title.toLowerCase().includes(search.toLowerCase());
    const matchesGenre = activeGenre === "All" || (a.genres || []).includes(activeGenre);
    return matchesSearch && matchesGenre;
  });

  return (
    <main className="min-h-screen bg-background pt-20">
      <div className="container mx-auto px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-display text-3xl font-bold text-foreground mb-6">Browse Anime</h1>

          {/* Search */}
          <div className="relative mb-6 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search anime..."
              className="w-full bg-secondary rounded-xl pl-10 pr-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>

          {/* Genre filters */}
          <div className="flex gap-2 flex-wrap mb-8">
            {genres.map((g) => (
              <button
                key={g}
                onClick={() => setActiveGenre(g)}
                className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors ${
                  g === activeGenre
                    ? "bg-primary text-primary-foreground"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                {g}
              </button>
            ))}
          </div>

          {/* Grid */}
          {isLoading ? (
            <div className="text-center py-20">
              <Loader2 className="animate-spin text-primary mx-auto" size={24} />
            </div>
          ) : filtered.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 md:gap-6">
              {filtered.map((a, i) => (
                <motion.div
                  key={a.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.4 }}
                >
                  <Link to={`/anime/${a.slug}`} className="group block anime-card-hover">
                    <div className="relative aspect-[3/4] rounded-xl overflow-hidden card-shadow">
                      {a.poster_url ? (
                        <img
                          src={a.poster_url}
                          alt={a.title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                          loading="lazy"
                        />
                      ) : (
                        <div className="w-full h-full bg-secondary flex items-center justify-center">
                          <Play size={24} className="text-muted-foreground" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-4">
                        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary text-primary-foreground text-xs font-semibold">
                          <Play size={12} fill="currentColor" />
                          Watch Now
                        </div>
                      </div>
                      {a.status === "Airing" && (
                        <div className="absolute top-3 left-3 px-2 py-0.5 rounded-md bg-primary text-primary-foreground text-[10px] font-bold uppercase tracking-wider">
                          New
                        </div>
                      )}
                      {a.score && (
                        <div className="absolute top-3 right-3 flex items-center gap-1 px-2 py-0.5 rounded-md bg-background/80 backdrop-blur-sm text-xs font-semibold">
                          <Star size={10} className="text-primary fill-primary" />
                          {a.score}
                        </div>
                      )}
                    </div>
                    <div className="mt-3 px-1">
                      <h3 className="font-semibold text-sm text-foreground line-clamp-2 group-hover:text-primary transition-colors">
                        {a.title}
                      </h3>
                      <p className="text-xs text-muted-foreground mt-1">
                        {(a.genres || []).slice(0, 2).join(" · ")}{a.year ? ` · ${a.year}` : ""}
                      </p>
                    </div>
                  </Link>
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <p className="text-muted-foreground">No anime found matching your criteria.</p>
            </div>
          )}
        </motion.div>
      </div>
      <Footer />
    </main>
  );
};

export default BrowsePage;
