import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="border-t border-border py-12 mt-16">
    <div className="container mx-auto px-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
              <span className="font-display font-bold text-primary-foreground text-xs">A+</span>
            </div>
            <span className="font-display font-bold text-foreground">Akira+</span>
          </div>
          <p className="text-xs text-muted-foreground">Your premium destination for anime streaming.</p>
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
            <h4 className="font-semibold text-sm text-foreground mb-3">{col.title}</h4>
            <ul className="space-y-2">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link to={l.to} className="text-xs text-muted-foreground hover:text-foreground transition-colors">{l.label}</Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-10 pt-6 border-t border-border text-center">
        <p className="text-xs text-muted-foreground">© 2025 Akira+. All rights reserved.</p>
      </div>
    </div>
  </footer>
);

export default Footer;
