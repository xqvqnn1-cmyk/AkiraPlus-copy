import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, Search, Loader2, Check, X, User, Shield, AlertTriangle, UserCheck } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

type ConfirmAction = {
  title: string;
  message: string;
  onConfirm: () => void;
};

const ConfirmDialog = ({ action, onClose }: { action: ConfirmAction; onClose: () => void }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm"
    onClick={onClose}
  >
    <motion.div
      initial={{ scale: 0.95, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 0.95, opacity: 0 }}
      onClick={(e) => e.stopPropagation()}
      className="bg-card border border-border rounded-2xl p-6 shadow-2xl max-w-sm w-full mx-4"
    >
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 rounded-xl bg-primary/10">
          <AlertTriangle size={18} className="text-primary" />
        </div>
        <h3 className="font-semibold text-foreground">{action.title}</h3>
      </div>
      <p className="text-sm text-muted-foreground mb-6">{action.message}</p>
      <div className="flex gap-3 justify-end">
        <button onClick={onClose} className="px-4 py-2 rounded-xl border border-border text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors">
          Cancel
        </button>
        <button
          onClick={() => { action.onConfirm(); onClose(); }}
          className="px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          Confirm
        </button>
      </div>
    </motion.div>
  </motion.div>
);

const UserManager = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);

  const { data: profiles = [], isLoading } = useQuery({
    queryKey: ["admin_profiles"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  // Fetch all user roles
  const { data: userRoles = [] } = useQuery({
    queryKey: ["admin_user_roles"],
    queryFn: async () => {
      const { data, error } = await supabase.from("user_roles").select("*");
      if (error) throw error;
      return data;
    },
  });

  const getRoles = (userId: string) =>
    userRoles.filter((r) => r.user_id === userId).map((r) => r.role);

  const togglePremium = useMutation({
    mutationFn: async ({ userId, isPremium }: { userId: string; isPremium: boolean }) => {
      const { error } = await supabase
        .from("profiles")
        .update({ is_premium: isPremium, premium_until: null } as any)
        .eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_profiles"] });
      toast.success("Premium status updated");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const toggleRole = useMutation({
    mutationFn: async ({ userId, role, add }: { userId: string; role: "moderator"; add: boolean }) => {
      if (add) {
        const { error } = await supabase.from("user_roles").insert({ user_id: userId, role } as any);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("user_roles").delete().eq("user_id", userId).eq("role", role);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin_user_roles"] });
      toast.success("Role updated");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const filtered = profiles.filter((p: any) =>
    (p.username || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.user_id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div>
      <h2 className="font-display text-xl font-bold text-foreground mb-2">Users</h2>
      <p className="text-xs text-muted-foreground mb-6">Manage premium status, moderator roles & more</p>

      <AnimatePresence>
        {confirmAction && (
          <ConfirmDialog action={confirmAction} onClose={() => setConfirmAction(null)} />
        )}
      </AnimatePresence>

      <div className="relative mb-6">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search by username..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-card border border-border rounded-xl pl-11 pr-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/30 transition-all placeholder:text-muted-foreground/40"
        />
      </div>

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="animate-spin text-primary" size={24} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 rounded-2xl border border-dashed border-border bg-card/50">
          <User size={32} className="text-muted-foreground mx-auto mb-3" />
          <p className="text-sm text-muted-foreground">No users found</p>
        </div>
      ) : (
        <div className="grid gap-2">
          {filtered.map((profile: any) => {
            const roles = getRoles(profile.user_id);
            const isMod = roles.includes("moderator");
            const isAdminRole = roles.includes("admin");

            return (
              <motion.div
                key={profile.id}
                layout
                className="flex items-center gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/20 transition-all"
              >
                <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center flex-shrink-0 overflow-hidden">
                  {profile.avatar_url ? (
                    <img src={profile.avatar_url} alt="" className="w-full h-full rounded-full object-cover" />
                  ) : (
                    <User size={16} className="text-muted-foreground" />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-foreground text-sm">
                      {profile.username || "Unnamed User"}
                    </h3>
                    {isAdminRole && (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-destructive/10 text-destructive text-[10px] font-bold">
                        <Shield size={8} /> Admin
                      </span>
                    )}
                    {(profile as any).is_premium && (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold">
                        <Crown size={10} /> Premium
                      </span>
                    )}
                    {isMod && (
                      <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent text-accent-foreground text-[10px] font-bold">
                        <UserCheck size={8} /> Moderator
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-0.5 truncate">
                    {profile.bio || `ID: ${profile.user_id}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {/* Toggle Premium */}
                  <button
                    onClick={() =>
                      setConfirmAction({
                        title: (profile as any).is_premium ? "Remove Premium" : "Grant Premium",
                        message: `${(profile as any).is_premium ? "Remove premium from" : "Grant premium to"} ${profile.username || "this user"}?`,
                        onConfirm: () => togglePremium.mutate({
                          userId: profile.user_id,
                          isPremium: !(profile as any).is_premium,
                        }),
                      })
                    }
                    disabled={togglePremium.isPending}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                      (profile as any).is_premium
                        ? "bg-destructive/10 text-destructive hover:bg-destructive/20"
                        : "bg-primary/10 text-primary hover:bg-primary/20"
                    }`}
                  >
                    {(profile as any).is_premium ? <X size={10} /> : <Crown size={10} />}
                    {(profile as any).is_premium ? "Remove" : "Premium"}
                  </button>

                  {/* Toggle Moderator — don't show for admin users */}
                  {!isAdminRole && (
                    <button
                      onClick={() =>
                        setConfirmAction({
                          title: isMod ? "Remove Moderator" : "Grant Moderator",
                          message: `${isMod ? "Remove moderator role from" : "Grant support moderator role to"} ${profile.username || "this user"}? ${
                            !isMod ? "They will only have access to support chat." : ""
                          }`,
                          onConfirm: () => toggleRole.mutate({
                            userId: profile.user_id,
                            role: "moderator",
                            add: !isMod,
                          }),
                        })
                      }
                      disabled={toggleRole.isPending}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all ${
                        isMod
                          ? "bg-destructive/10 text-destructive hover:bg-destructive/20"
                          : "bg-accent text-accent-foreground hover:opacity-80"
                      }`}
                    >
                      {isMod ? <X size={10} /> : <UserCheck size={10} />}
                      {isMod ? "Unmod" : "Mod"}
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default UserManager;
