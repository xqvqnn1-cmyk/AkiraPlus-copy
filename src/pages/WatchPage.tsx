import { useParams, useNavigate } from "react-router-dom";
import { useCallback, useMemo, useRef } from "react";
import { Loader2 } from "lucide-react";
import VideoPlayer from "@/components/VideoPlayer";
import EpisodeList from "@/components/EpisodeList";
import AdBanner from "@/components/AdBanner";
import CommentSection from "@/components/CommentSection";
import PremiumBanner from "@/components/PremiumBanner";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { useWatchHistory } from "@/hooks/useWatchHistory";
import { usePremium } from "@/hooks/usePremium";

const WatchPage = () => {
  const { animeId, seasonId, episodeId } = useParams();
  const navigate = useNavigate();
  const { upsertProgress, history } = useWatchHistory();
  const { isPremium } = usePremium();

  // Fetch anime by slug
  const { data: anime, isLoading: animeLoading } = useQuery({
    queryKey: ["watch_anime", animeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("anime_series")
        .select("*")
        .eq("slug", animeId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!animeId,
  });

  // Fetch season
  const { data: season } = useQuery({
    queryKey: ["watch_season", seasonId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("anime_seasons")
        .select("*")
        .eq("id", seasonId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!seasonId,
  });

  // Fetch episodes for this season
  const { data: episodes = [] } = useQuery({
    queryKey: ["watch_episodes", seasonId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("anime_episodes")
        .select("*")
        .eq("season_id", seasonId!)
        .order("episode_number");
      if (error) throw error;
      return data;
    },
    enabled: !!seasonId,
  });

  // Fetch current episode
  const { data: episode } = useQuery({
    queryKey: ["watch_episode", episodeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("anime_episodes")
        .select("*")
        .eq("id", episodeId!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!episodeId,
  });

  // Generate signed URL for video playback from private bucket
  const { data: videoUrl } = useQuery({
    queryKey: ["video_url", episode?.video_path],
    queryFn: async () => {
      if (!episode?.video_path) return null;
      const { data, error } = await supabase.storage
        .from("videos")
        .createSignedUrl(episode.video_path, 3600);
      if (error) throw error;
      return data.signedUrl;
    },
    enabled: !!episode?.video_path,
    staleTime: 30 * 60 * 1000,
  });

  // Fetch ads for this episode (only for non-premium users)
  const { data: adsRaw = [] } = useQuery({
    queryKey: ["episode_ads_player", episodeId],
    queryFn: async () => {
      if (!episodeId) return [];
      const { data, error } = await supabase
        .from("episode_ads")
        .select("*")
        .eq("episode_id", episodeId)
        .order("trigger_at_seconds");
      if (error) throw error;
      return data;
    },
    enabled: !!episodeId && !isPremium,
  });

  // Generate signed URLs for ad videos
  const { data: ads = [] } = useQuery({
    queryKey: ["episode_ad_urls", adsRaw.map((a: any) => a.id).join(",")],
    queryFn: async () => {
      const results = [];
      for (const ad of adsRaw) {
        const { data, error } = await supabase.storage
          .from("videos")
          .createSignedUrl((ad as any).video_path, 3600);
        if (!error && data) {
          results.push({
            id: (ad as any).id,
            trigger_at_seconds: (ad as any).trigger_at_seconds,
            duration_seconds: (ad as any).duration_seconds,
            video_url: data.signedUrl,
            title: (ad as any).title,
          });
        }
      }
      return results;
    },
    enabled: adsRaw.length > 0 && !isPremium,
    staleTime: 30 * 60 * 1000,
  });

  // Get saved progress for this episode
  const savedProgress = history.find((h) => h.episode_id === episodeId);

  const durationSynced = useRef(false);

  const handleProgressUpdate = useCallback(
    (currentTime: number, duration: number) => {
      if (!anime?.id || !seasonId || !episodeId) return;

      // Auto-sync duration_minutes once per session when real duration is known
      if (!durationSynced.current && duration > 0 && episode) {
        const realSeconds = Math.round(duration);
        const realMinutes = Math.round(duration / 60);
        const storedSeconds = (episode as any).duration_seconds;
        if (realSeconds > 0 && realSeconds !== storedSeconds) {
          durationSynced.current = true;
          supabase
            .from("anime_episodes")
            .update({ duration_minutes: realMinutes, duration_seconds: realSeconds } as any)
            .eq("id", episodeId)
            .then(({ error }) => {
              if (error) console.error("Duration sync failed:", error);
            });
        } else {
          durationSynced.current = true;
        }
      }

      upsertProgress.mutate({
        animeId: anime.id,
        seasonId,
        episodeId,
        progressSeconds: Math.floor(currentTime),
        durationSeconds: Math.floor(duration),
      });
    },
    [anime?.id, seasonId, episodeId, upsertProgress, episode]
  );

  // Find next episode
  const nextEpisode = useMemo(() => {
    if (!episode || episodes.length === 0) return null;
    const sorted = [...episodes].sort((a, b) => a.episode_number - b.episode_number);
    const idx = sorted.findIndex((e) => e.id === episode.id);
    return idx >= 0 && idx < sorted.length - 1 ? sorted[idx + 1] : null;
  }, [episodes, episode]);

  const handleEnded = useCallback(() => {
    if (nextEpisode && animeId && seasonId) {
      navigate(`/watch/${animeId}/${seasonId}/${nextEpisode.id}`);
    }
  }, [nextEpisode, animeId, seasonId, navigate]);

  if (animeLoading) {
    return (
      <main className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </main>
    );
  }

  if (!anime) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background pt-16">
        <p className="text-muted-foreground">Not found.</p>
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-background pt-16">
      <div className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Player */}
          <div className="lg:col-span-2">
            <VideoPlayer
              animeTitle={anime.title}
              episodeTitle={episode?.title || "Episode"}
              episodeNumber={episode?.episode_number || 1}
              animeSlug={anime.slug}
              thumbnail={episode?.thumbnail_url || anime.poster_url || undefined}
              videoUrl={videoUrl || undefined}
              initialProgress={savedProgress?.progress_seconds}
              autoPlay={true}
              ads={ads}
              isPremium={isPremium}
              skipIntroStart={(episode as any)?.skip_intro_start ?? null}
              skipIntroEnd={(episode as any)?.skip_intro_end ?? null}
              onProgressUpdate={handleProgressUpdate}
              onEnded={handleEnded}
            />
            <div className="mt-4">
              <PremiumBanner />
            </div>
            <div className="mt-4">
              <AdBanner placement="video" />
            </div>
            <div className="mt-6 p-5 rounded-2xl bg-card/50 backdrop-blur-xl border border-border/30">
              <h1 className="font-display text-xl font-bold text-foreground">
                {anime.title}
              </h1>
              <p className="text-sm text-primary font-medium mt-1">
                {season ? `Season ${season.season_number} · ` : ""}Episode {episode?.episode_number || 1}
              </p>
              {episode?.description && (
                <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
                  {episode.description}
                </p>
              )}
            </div>
            {episodeId && <CommentSection episodeId={episodeId} />}
          </div>

          {/* Episode list sidebar */}
          <div>
            <div className="sticky top-20">
              <h3 className="font-display text-lg font-bold text-foreground mb-4 flex items-center gap-2">
                <span className="text-gradient">Up Next</span>
              </h3>
              <div className="max-h-[70vh] overflow-y-auto pr-1 rounded-2xl">
                <EpisodeList
                  episodes={episodes}
                  animeSlug={anime.slug}
                  seasonId={seasonId || ""}
                  currentEpisodeId={episodeId}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
};

export default WatchPage;
