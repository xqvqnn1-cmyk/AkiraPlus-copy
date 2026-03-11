import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";

export const usePremium = () => {
  const { user } = useAuth();

  const { data: isPremium = false, isLoading } = useQuery({
    queryKey: ["premium_status", user?.id],
    queryFn: async () => {
      if (!user) return false;
      const { data, error } = await supabase
        .from("profiles")
        .select("is_premium, premium_until")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error || !data) return false;
      // Check if premium is active (no expiry or expiry in future)
      if (!(data as any).is_premium) return false;
      const until = (data as any).premium_until;
      if (until && new Date(until) < new Date()) return false;
      return true;
    },
    enabled: !!user,
  });

  return { isPremium, isLoading };
};
