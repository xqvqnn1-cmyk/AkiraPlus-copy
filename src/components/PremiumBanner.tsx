import { Crown, Sparkles, Zap } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { usePremium } from "@/hooks/usePremium";

const PremiumBanner = () => {
  const { user } = useAuth();
  const { isPremium } = usePremium();

  if (isPremium || !user) return null;

  return (
    <div className="rounded-2xl border border-primary/20 bg-gradient-to-r from-primary/5 via-primary/10 to-accent/5 p-5 flex items-center gap-4 flex-wrap">
      <div className="p-3 rounded-xl bg-primary/10 border border-primary/20">
        <Crown size={20} className="text-primary" />
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-display font-bold text-foreground text-sm flex items-center gap-1.5">
          <Sparkles size={12} className="text-primary" /> Upgrade to Premium
        </h4>
        <p className="text-xs text-muted-foreground mt-0.5">
          Ad-free streaming, HD quality & exclusive content
        </p>
      </div>
      <Link
        to="/settings"
        className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-bold hover:opacity-90 transition-opacity glow-primary"
      >
        <Zap size={14} />
        Go Premium
      </Link>
    </div>
  );
};

export default PremiumBanner;
