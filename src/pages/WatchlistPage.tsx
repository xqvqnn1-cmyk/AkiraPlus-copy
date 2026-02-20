import { BookmarkPlus } from "lucide-react";
import { motion } from "framer-motion";
import AnimeCard from "@/components/AnimeCard";
import Footer from "@/components/Footer";
import { animeList } from "@/data/animeData";
import { useWatchlist } from "@/hooks/useWatchlist";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "react-router-dom";

const WatchlistPage = () => {
  const { user } = useAuth();
  const { watchlist, isLoading } = useWatchlist();

  const watchlistAnime = animeList.filter((a) =>
    watchlist.some((w) => w.anime_id === a.id)
  );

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
            {watchlistAnime.length} anime saved
          </p>

          {isLoading ? (
            <p className="text-muted-foreground">Loading...</p>
          ) : watchlistAnime.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 md:gap-6">
              {watchlistAnime.map((a, i) => (
                <AnimeCard key={a.id} anime={a} index={i} />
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
