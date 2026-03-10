import { useState } from "react";
import { motion } from "framer-motion";
import { User, Trash2, Save, Loader2, History, Moon, Sun } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import Footer from "@/components/Footer";

const SettingsPage = () => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [isDark, setIsDark] = useState(true);

  // Fetch profile
  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile", user?.id],
    queryFn: async () => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [initialized, setInitialized] = useState(false);

  if (profile && !initialized) {
    setUsername(profile.username || "");
    setBio(profile.bio || "");
    setAvatarUrl(profile.avatar_url || "");
    setInitialized(true);
  }

  const updateProfile = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase
        .from("profiles")
        .update({ username, bio, avatar_url: avatarUrl || null, updated_at: new Date().toISOString() })
        .eq("user_id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profile"] });
      toast.success("Profile updated!");
    },
    onError: (e) => toast.error(e.message),
  });

  // Fetch watch history
  const { data: historyItems = [] } = useQuery({
    queryKey: ["settings_history", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data, error } = await supabase
        .from("watch_history")
        .select("*")
        .eq("user_id", user.id)
        .order("watched_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const clearHistory = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("watch_history").delete().eq("user_id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["settings_history"] });
      queryClient.invalidateQueries({ queryKey: ["watch_history"] });
      queryClient.invalidateQueries({ queryKey: ["continue_watching"] });
      toast.success("Watch history cleared!");
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteAccount = async () => {
    if (!confirm("Are you sure you want to delete your account? This action cannot be undone.")) return;
    await signOut();
    toast.success("Signed out. Contact support to fully delete your account.");
    navigate("/");
  };

  if (!user) {
    return (
      <main className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <p className="text-muted-foreground">Please log in to access settings.</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background pt-20 pb-12">
      <div className="container mx-auto px-4 max-w-2xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="font-display text-2xl font-bold text-foreground mb-8">Settings</h1>

          {/* Profile Section */}
          <section className="rounded-2xl border border-border bg-card p-6 mb-6">
            <h2 className="font-display text-lg font-bold text-foreground mb-4 flex items-center gap-2">
              <User size={18} className="text-primary" /> Profile
            </h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Username</label>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="Your username"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Avatar URL</label>
                <input
                  value={avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50"
                  placeholder="https://..."
                />
              </div>
              <div>
                <label className="text-xs font-medium text-muted-foreground mb-1 block">Bio</label>
                <textarea
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  rows={3}
                  className="w-full bg-secondary rounded-xl px-4 py-2.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/50 resize-none"
                  placeholder="Tell us about yourself..."
                />
              </div>
              <button
                onClick={() => updateProfile.mutate()}
                disabled={updateProfile.isPending}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
              >
                {updateProfile.isPending ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                Save Changes
              </button>
            </div>
          </section>

          {/* Watch History */}
          <section className="rounded-2xl border border-border bg-card p-6 mb-6">
            <h2 className="font-display text-lg font-bold text-foreground mb-4 flex items-center gap-2">
              <History size={18} className="text-primary" /> Watch History
            </h2>
            <p className="text-sm text-muted-foreground mb-4">
              You have {historyItems.length} entries in your watch history.
            </p>
            <button
              onClick={() => clearHistory.mutate()}
              disabled={clearHistory.isPending || historyItems.length === 0}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-destructive/10 text-destructive text-sm font-medium hover:bg-destructive/20 transition-colors disabled:opacity-40"
            >
              {clearHistory.isPending ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
              Clear All History
            </button>
          </section>

          {/* Danger Zone */}
          <section className="rounded-2xl border border-destructive/30 bg-card p-6">
            <h2 className="font-display text-lg font-bold text-destructive mb-4">Danger Zone</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Deleting your account is permanent and cannot be undone.
            </p>
            <button
              onClick={deleteAccount}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-destructive text-destructive-foreground text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <Trash2 size={14} /> Delete Account
            </button>
          </section>
        </motion.div>
      </div>
      <Footer />
    </main>
  );
};

export default SettingsPage;
