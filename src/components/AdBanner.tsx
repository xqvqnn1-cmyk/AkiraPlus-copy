import { X, Crown } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { usePremium } from "@/hooks/usePremium";
import { useAuth } from "@/hooks/useAuth";

const adMessages = [
  { text: "Upgrade to Akira+ Premium for an ad-free experience!", cta: "Go Premium" },
  { text: "Tired of interruptions? Premium gives you uninterrupted anime.", cta: "Upgrade Now" },
  { text: "Support Akira+ and enjoy ad-free streaming with Premium!", cta: "Learn More" },
];

const AdBanner = ({ placement = "inline" }: { placement?: "inline" | "video" }) => {
  const { user } = useAuth();
  const { isPremium } = usePremium();
  const [dismissed, setDismissed] = useState(false);

  // Don't show ads for premium users or if dismissed
  if (isPremium || dismissed) return null;

  const ad = adMessages[Math.floor(Math.random() * adMessages.length)];

  if (placement === "video") {
    return (
      <div className="relative w-full bg-gradient-to-r from-primary/20 via-accent/10 to-primary/20 border border-primary/20 rounded-xl p-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-primary/10">
            <Crown size={16} className="text-primary" />
          </div>
          <p className="text-sm text-foreground font-medium">{ad.text}</p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <Link
            to="/settings"
            className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-opacity"
          >
            {ad.cta}
          </Link>
          <button
            onClick={() => setDismissed(true)}
            className="p-1.5 rounded-lg hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    );
  }

  // Inline banner (for pages)
  return (
    <div className="relative bg-gradient-to-r from-primary/10 via-accent/5 to-primary/10 border border-border rounded-xl p-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 min-w-0">
        <Crown size={14} className="text-primary flex-shrink-0" />
        <p className="text-xs text-muted-foreground truncate">{ad.text}</p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <Link
          to="/settings"
          className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-[10px] font-semibold hover:opacity-90 transition-opacity whitespace-nowrap"
        >
          {ad.cta}
        </Link>
        <button onClick={() => setDismissed(true)} className="p-1 rounded hover:bg-secondary text-muted-foreground">
          <X size={12} />
        </button>
      </div>
    </div>
  );
};

export default AdBanner;
