import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="border-t border-border/40 py-16 mt-20">
    <div className="container mx-auto px-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-10">
        <div>
          <div className="flex items-center gap-2.5 mb-5">
            <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center glow-sm">
              <span className="font-display font-bold text-primary-foreground text-xs">A+</span>
            </div>
            <span className="font-display font-bold text-foreground tracking-tight">Akira<span className="text-primary">+</span></span>
          </div>
          <p className="text-xs text-muted-foreground/70 leading-relaxed">Your premium destination for anime streaming.</p>
        </div>
        {[
          { title: "Browse", links: [
            { label: "Popular", to: "/browse" },
            { label: "New Releases", to: "/browse" },
            { label: "Schedule", to: "/schedule" },
          ]},
          { title: "Account", links: [
            { label: "Watchlist", to: "/watchlist" },
            { label: "Settings", to: "/settings" },
          ]},
          { title: "Help", links: [
            { label: "FAQ", to: "/faq" },
            { label: "Contact", to: "/contact" },
            { label: "Terms", to: "/terms" },
            { label: "Privacy", to: "/privacy" },
          ]},
        ].map((col) => (
          <div key={col.title}>
            <h4 className="font-semibold text-xs text-foreground/80 uppercase tracking-wider mb-4">{col.title}</h4>
            <ul className="space-y-2.5">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="text-xs text-muted-foreground/60 hover:text-foreground transition-colors">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-12 pt-6 border-t border-border/30 text-center">
        <p className="text-[11px] text-muted-foreground/40">© 2025 Akira+. All rights reserved.</p>
      </div>
    </div>
  </footer>
);

export default Footer;
