import { BookmarkPlus } from "lucide-react";
import { motion } from "framer-motion";
import AnimeCard from "@/components/AnimeCard";
import Footer from "@/components/Footer";
import { animeList } from "@/data/animeData";

const WatchlistPage = () => {
  // Mock: show first 3 as "watchlist"
  const watchlist = animeList.slice(0, 3);

  return (
    <main className="min-h-screen bg-background pt-20">
      <div className="container mx-auto px-4">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-display text-3xl font-bold text-foreground mb-2">My Watchlist</h1>
          <p className="text-sm text-muted-foreground mb-8">
            {watchlist.length} anime saved
          </p>

          {watchlist.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 md:gap-6">
              {watchlist.map((a, i) => (
                <AnimeCard key={a.id} anime={a} index={i} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20">
              <BookmarkPlus size={48} className="text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">Your watchlist is empty.</p>
            </div>
          )}
        </motion.div>
      </div>
      <Footer />
    </main>
  );
};

export default WatchlistPage;
