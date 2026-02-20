import { useState } from "react";
import { Search, Filter } from "lucide-react";
import { motion } from "framer-motion";
import AnimeCard from "@/components/AnimeCard";
import Footer from "@/components/Footer";
import { animeList } from "@/data/animeData";

const genres = ["All", "Action", "Fantasy", "Romance", "Sci-Fi", "Horror", "Comedy", "Drama"];

const BrowsePage = () => {
  const [search, setSearch] = useState("");
  const [activeGenre, setActiveGenre] = useState("All");

  const filtered = animeList.filter((a) => {
    const matchesSearch = a.title.toLowerCase().includes(search.toLowerCase());
    const matchesGenre = activeGenre === "All" || a.genres.includes(activeGenre);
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
          {filtered.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 md:gap-6">
              {filtered.map((a, i) => (
                <AnimeCard key={a.id} anime={a} index={i} />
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
