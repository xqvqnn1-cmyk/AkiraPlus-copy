import { useParams } from "react-router-dom";
import { getAnimeById } from "@/data/animeData";
import VideoPlayer from "@/components/VideoPlayer";
import EpisodeList from "@/components/EpisodeList";

const WatchPage = () => {
  const { animeId, seasonId, episodeId } = useParams();
  const anime = getAnimeById(animeId || "");

  if (!anime) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background pt-16">
        <p className="text-muted-foreground">Not found.</p>
      </div>
    );
  }

  const season = anime.seasons.find((s) => s.id === seasonId) || anime.seasons[0];
  const episode = season.episodes.find((e) => e.id === episodeId) || season.episodes[0];

  return (
    <main className="min-h-screen bg-background pt-16">
      <div className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Player */}
          <div className="lg:col-span-2">
            <VideoPlayer
              animeTitle={anime.title}
              episodeTitle={episode.title}
              episodeNumber={episode.number}
              animeId={anime.id}
              thumbnail={episode.thumbnail}
            />
            <div className="mt-6">
              <h1 className="font-display text-xl font-bold text-foreground">
                {anime.title}
              </h1>
              <p className="text-sm text-primary font-medium mt-1">
                Season {season.number} · Episode {episode.number}
              </p>
              <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
                {episode.description}
              </p>
            </div>
          </div>

          {/* Episode list sidebar */}
          <div>
            <h3 className="font-display text-lg font-bold text-foreground mb-4">Up Next</h3>
            <div className="max-h-[70vh] overflow-y-auto scrollbar-hide">
              <EpisodeList
                episodes={season.episodes}
                animeId={anime.id}
                seasonId={season.id}
                currentEpisodeId={episode.id}
              />
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default WatchPage;
