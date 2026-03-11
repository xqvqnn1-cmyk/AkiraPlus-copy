import { motion } from "framer-motion";
import { MessageSquare, Loader2, LayoutDashboard } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useIsMod } from "@/hooks/useIsMod";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import SupportManager from "@/components/admin/SupportManager";

const ModDashboard = () => {
  const { user } = useAuth();
  const { isMod, isLoading: modLoading } = useIsMod();
  const { isAdmin, isLoading: adminLoading } = useIsAdmin();

  const loading = modLoading || adminLoading;

  if (loading) {
    return (
      <main className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <Loader2 className="animate-spin text-primary" size={32} />
      </main>
    );
  }

  if (!user || (!isMod && !isAdmin)) {
    return (
      <main className="min-h-screen bg-background pt-20 flex items-center justify-center">
        <div className="text-center">
          <LayoutDashboard size={48} className="text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">Access denied. Moderators only.</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-background pt-20 pb-12">
      <div className="container mx-auto px-4 max-w-5xl">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-4 mb-8">
            <div className="p-3 rounded-2xl bg-accent/10 border border-accent/20">
              <MessageSquare size={24} className="text-accent" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-foreground">Moderator Panel</h1>
              <p className="text-sm text-muted-foreground">Manage support conversations</p>
            </div>
          </div>

          <SupportManager />
        </motion.div>
      </div>
    </main>
  );
};

export default ModDashboard;
