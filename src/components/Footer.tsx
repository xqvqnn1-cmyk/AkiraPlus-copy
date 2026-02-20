import { Link } from "react-router-dom";

const Footer = () => (
  <footer className="border-t border-border py-12 mt-16">
    <div className="container mx-auto px-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2 mb-4">
            <div className="w-7 h-7 rounded-lg bg-primary flex items-center justify-center">
              <span className="font-display font-bold text-primary-foreground text-xs">AN</span>
            </div>
            <span className="font-display font-bold text-foreground">AniStream</span>
          </div>
          <p className="text-xs text-muted-foreground">Your gateway to the best anime streaming experience.</p>
        </div>
        {[
          { title: "Browse", links: ["Popular", "New Releases", "Genres", "Schedule"] },
          { title: "Account", links: ["Profile", "Watchlist", "History", "Settings"] },
          { title: "Help", links: ["FAQ", "Contact", "Terms", "Privacy"] },
        ].map((col) => (
          <div key={col.title}>
            <h4 className="font-semibold text-sm text-foreground mb-3">{col.title}</h4>
            <ul className="space-y-2">
              {col.links.map((l) => (
                <li key={l}>
                  <span className="text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer">{l}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-10 pt-6 border-t border-border text-center">
        <p className="text-xs text-muted-foreground">© 2025 AniStream. All rights reserved.</p>
      </div>
    </div>
  </footer>
);

export default Footer;
