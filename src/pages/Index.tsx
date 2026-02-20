import HeroBanner from "@/components/HeroBanner";
import AnimeRow from "@/components/AnimeRow";
import Footer from "@/components/Footer";
import { trendingAnime, newReleases, completedAnime } from "@/data/animeData";

const Index = () => {
  return (
    <main className="min-h-screen bg-background">
      <HeroBanner />
      <div className="-mt-16 relative z-10">
        <AnimeRow title="🔥 Trending Now" anime={trendingAnime} />
        <AnimeRow title="✨ New Releases" anime={newReleases} />
        <AnimeRow title="🏆 Completed Series" anime={completedAnime} />
      </div>
      <Footer />
    </main>
  );
};

export default Index;
