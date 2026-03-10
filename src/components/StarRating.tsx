import { useState } from "react";
import { Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

interface StarRatingProps {
  animeId: string;
  size?: number;
  showCount?: boolean;
}

const StarRating = ({ animeId, size = 20, showCount = true }: StarRatingProps) => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [hovered, setHovered] = useState(0);

  // Fetch average rating
  const { data: avgData } = useQuery({
    queryKey: ["anime_avg_rating", animeId],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_anime_avg_rating", { p_anime_id: animeId });
      if (error) throw error;
      return data?.[0] || { avg_rating: 0, total_ratings: 0 };
    },
  });

  // Fetch user's own rating
  const { data: userRating } = useQuery({
    queryKey: ["user_rating", animeId, user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("anime_ratings")
        .select("rating")
        .eq("user_id", user.id)
        .eq("anime_id", animeId)
        .maybeSingle();
      if (error) throw error;
      return data?.rating || null;
    },
    enabled: !!user,
  });

  const rateMutation = useMutation({
    mutationFn: async (rating: number) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("anime_ratings").upsert(
        { user_id: user.id, anime_id: animeId, rating, updated_at: new Date().toISOString() },
        { onConflict: "user_id,anime_id" }
      );
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["anime_avg_rating", animeId] });
      queryClient.invalidateQueries({ queryKey: ["user_rating", animeId] });
      toast.success("Rating saved!");
    },
    onError: (e) => toast.error(e.message),
  });

  const avg = Number(avgData?.avg_rating || 0);
  const total = Number(avgData?.total_ratings || 0);
  const displayRating = hovered || userRating || Math.round(avg);

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-0.5" onMouseLeave={() => setHovered(0)}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            onClick={() => {
              if (!user) { toast.error("Please log in to rate"); return; }
              rateMutation.mutate(star);
            }}
            onMouseEnter={() => setHovered(star)}
            className="transition-transform hover:scale-110"
          >
            <Star
              size={size}
              className={`transition-colors ${
                star <= displayRating
                  ? "text-primary fill-primary"
                  : "text-muted-foreground/30"
              }`}
            />
          </button>
        ))}
      </div>
      <span className="font-bold text-foreground text-sm">{avg > 0 ? avg : "—"}</span>
      {showCount && total > 0 && (
        <span className="text-xs text-muted-foreground">({total})</span>
      )}
    </div>
  );
};

export default StarRating;
