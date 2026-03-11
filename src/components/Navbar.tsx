import { useState, useEffect, useRef } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Search, Menu, X, User, LogOut, Shield, Star, Play, Settings, Sun, Moon, MessageSquare } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/hooks/useAuth";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useIsMod } from "@/hooks/useIsMod";
import { supabase } from "@/integrations/supabase/client";
import { useTheme } from "@/hooks/useTheme";
import { useI18n } from "@/hooks/useI18n";

const navLinkKeys = [
  { to: "/", key: "home" },
  { to: "/browse", key: "browse" },
  { to: "/schedule", key: "schedule" },
  { to: "/watchlist", key: "myList" },
];

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const searchTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { isAdmin } = useIsAdmin();
  const { isMod } = useIsMod();
  const { theme, toggleTheme } = useTheme();
  const { t } = useI18n();
  const navLinks = navLinkKeys.map((l) => ({ to: l.to, label: t(l.key) }));

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!searchQuery.trim()) { setSearchResults([]); return; }
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    searchTimerRef.current = setTimeout(async () => {
      setSearching(true);
      const { data } = await supabase
        .from("anime_series")
        .select("id, title, slug, poster_url, score, genres, year")
        .ilike("title", `%${searchQuery.trim()}%`)
        .limit(6);
      setSearchResults(data || []);
      setSearching(false);
    }, 300);
    return () => { if (searchTimerRef.current) clearTimeout(searchTimerRef.current); };
  }, [searchQuery]);

  useEffect(() => {
    setSearchOpen(false);
    setSearchQuery("");
    setSearchResults([]);
  }, [location.pathname]);

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${scrolled ? "glass" : "bg-transparent"}`}>
      <div className="container mx-auto flex items-center justify-between h-16 px-4">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-primary flex items-center justify-center glow-sm">
            <span className="font-display font-bold text-primary-foreground text-sm">A+</span>
          </div>
          <span className="font-display font-bold text-xl text-foreground hidden sm:block tracking-tight">
            Akira<span className="text-primary">+</span>
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${
                location.pathname === link.to
                  ? "text-primary bg-primary/10"
                  : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setSearchOpen(!searchOpen)}
            className="p-2.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-all"
          >
            <Search size={18} />
          </button>
          {user ? (
            <div className="hidden sm:flex items-center gap-1.5">
              {isAdmin && (
                <Link to="/admin" className="p-2.5 rounded-xl text-primary hover:bg-primary/10 transition-all" title="Admin">
                  <Shield size={16} />
                </Link>
              )}
              {isMod && !isAdmin && (
                <Link to="/mod" className="p-2.5 rounded-xl text-accent hover:bg-accent/10 transition-all" title="Mod Panel">
                  <MessageSquare size={16} />
                </Link>
              )}
              <Link to="/settings" className="p-2.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-all" title="Settings">
                <Settings size={16} />
              </Link>
              <button
                onClick={toggleTheme}
                className="p-2.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-all"
                title={theme === "dark" ? "Light mode" : "Dark mode"}
              >
                {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
              </button>
              <span className="text-xs text-muted-foreground truncate max-w-[100px] px-2">{user.email}</span>
              <button
                onClick={handleSignOut}
                className="p-2.5 rounded-xl text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-all"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="hidden sm:flex items-center gap-2 px-5 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-all glow-sm"
            >
              <User size={14} />
              {t("signIn")}
            </Link>
          )}
          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden p-2.5 rounded-xl text-muted-foreground hover:text-foreground transition-all"
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="border-t border-border/40 overflow-hidden bg-card/80 backdrop-blur-2xl"
          >
            <div className="container mx-auto px-4 py-4">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} />
                <input
                  autoFocus
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("searchAnime")}
                  className="w-full bg-secondary/60 rounded-xl pl-11 pr-4 py-3 text-sm text-foreground placeholder:text-muted-foreground/40 outline-none focus:ring-2 focus:ring-primary/30 transition-all"
                />
              </div>
              {searchQuery.trim() && (
                <div className="mt-3 rounded-2xl bg-card border border-border overflow-hidden elevated-shadow">
                  {searching ? (
                    <div className="px-4 py-8 text-center text-sm text-muted-foreground">Searching...</div>
                  ) : searchResults.length === 0 ? (
                    <div className="px-4 py-8 text-center text-sm text-muted-foreground">No results found</div>
                  ) : (
                    <div className="flex flex-col">
                      {searchResults.map((anime) => (
                        <Link
                          key={anime.id}
                          to={`/anime/${anime.slug}`}
                          className="flex items-center gap-3 px-4 py-3 hover:bg-secondary/60 transition-colors"
                        >
                          {anime.poster_url ? (
                            <img src={anime.poster_url} alt={anime.title} className="w-10 h-14 rounded-lg object-cover flex-shrink-0" />
                          ) : (
                            <div className="w-10 h-14 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                              <Play size={12} className="text-muted-foreground" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-foreground line-clamp-1">{anime.title}</p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {(anime.genres || []).slice(0, 2).join(" · ")}{anime.year ? ` · ${anime.year}` : ""}
                            </p>
                          </div>
                          {anime.score && (
                            <div className="flex items-center gap-1 text-xs font-bold text-foreground bg-secondary/60 px-2 py-1 rounded-lg">
                              <Star size={10} className="text-primary fill-primary" />
                              {anime.score}
                            </div>
                          )}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden border-t border-border/40 overflow-hidden bg-card/90 backdrop-blur-2xl"
          >
            <div className="px-4 py-4 flex flex-col gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className={`px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    location.pathname === link.to
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-secondary/50"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
              {user ? (
                <>
                  <Link to="/settings" onClick={() => setMobileOpen(false)} className="flex items-center gap-2 px-4 py-3 rounded-xl text-muted-foreground hover:bg-secondary/50 text-sm font-medium">
                    <Settings size={16} /> {t("settings")}
                  </Link>
                  <button
                    onClick={toggleTheme}
                    className="flex items-center gap-2 px-4 py-3 rounded-xl text-muted-foreground hover:bg-secondary/50 text-sm font-medium"
                  >
                    {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                    {theme === "dark" ? t("lightMode") : t("darkMode")}
                  </button>
                  <button
                    onClick={() => { handleSignOut(); setMobileOpen(false); }}
                    className="flex items-center gap-2 px-4 py-3 rounded-xl text-muted-foreground hover:bg-secondary/50 text-sm font-medium mt-1"
                  >
                    <LogOut size={16} /> {t("signOut")}
                  </button>
                </>
              ) : (
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 px-4 py-3 rounded-xl bg-primary text-primary-foreground text-sm font-semibold mt-1"
                >
                  <User size={16} /> Sign In
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;
