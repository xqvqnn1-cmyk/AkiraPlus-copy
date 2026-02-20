import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export const useWatchHistory = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: history = [], isLoading } = useQuery({
    queryKey: ["watch_history", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("watch_history")
        .select("*")
        .eq("user_id", user.id)
        .order("watched_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const upsertProgress = useMutation({
    mutationFn: async (params: {
      animeId: string;
      seasonId: string;
      episodeId: string;
      progressSeconds: number;
      durationSeconds: number;
    }) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase
        .from("watch_history")
        .upsert(
          {
            user_id: user.id,
            anime_id: params.animeId,
            season_id: params.seasonId,
            episode_id: params.episodeId,
            progress_seconds: params.progressSeconds,
            duration_seconds: params.durationSeconds,
            watched_at: new Date().toISOString(),
          },
          { onConflict: "user_id,anime_id,season_id,episode_id" }
        );
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["watch_history"] }),
  });

  return { history, isLoading, upsertProgress };
};
