import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

export const useWatchlist = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: watchlist = [], isLoading } = useQuery({
    queryKey: ["watchlist", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("watchlist")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const addToWatchlist = useMutation({
    mutationFn: async (animeId: string) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase
        .from("watchlist")
        .insert({ user_id: user.id, anime_id: animeId });
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["watchlist"] }),
  });

  const removeFromWatchlist = useMutation({
    mutationFn: async (animeId: string) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase
        .from("watchlist")
        .delete()
        .eq("user_id", user.id)
        .eq("anime_id", animeId);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["watchlist"] }),
  });

  const isInWatchlist = (animeId: string) =>
    watchlist.some((w) => w.anime_id === animeId);

  return { watchlist, isLoading, addToWatchlist, removeFromWatchlist, isInWatchlist };
};
