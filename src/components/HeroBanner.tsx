import { Link } from "react-router-dom";
import { Play, Plus, Star, Info } from "lucide-react";
import { motion } from "framer-motion";
import heroBanner from "@/assets/hero-banner.jpg";
import { featuredAnime } from "@/data/animeData";

const HeroBanner = () => {
  return (
    <section className="relative w-full h-[85vh] min-h-[500px] overflow-hidden">
      {/* Background image */}
      <div className="absolute inset-0">
        <img
          src={heroBanner}
          alt="Featured anime"
          className="w-full h-full object-cover"
        />
        {/* Gradient overlays */}
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/70 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/30" />
      </div>

      {/* Content */}
      <div className="relative container mx-auto h-full flex items-end pb-20 px-4">
        <div className="max-w-2xl">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <div className="flex items-center gap-3 mb-4">
              <span className="px-3 py-1 rounded-md bg-primary text-primary-foreground text-xs font-bold uppercase tracking-wider">
                Featured
              </span>
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <Star size={14} className="text-primary fill-primary" />
                <span className="font-semibold text-foreground">{featuredAnime.score}</span>
              </div>
              <span className="text-xs text-muted-foreground px-2 py-0.5 rounded border border-border">
                {featuredAnime.rating}
              </span>
            </div>

            <h1 className="font-display text-4xl md:text-6xl font-bold text-foreground mb-2 leading-tight">
              {featuredAnime.title}
            </h1>
            <p className="text-sm text-muted-foreground font-medium mb-4">
              {featuredAnime.japaneseTitle}
            </p>

            <p className="text-muted-foreground text-sm md:text-base line-clamp-3 mb-8 max-w-lg">
              {featuredAnime.description}
            </p>

            <div className="flex items-center gap-3 flex-wrap">
              <Link
                to={`/watch/${featuredAnime.id}/s1/ep-1`}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity glow-primary"
              >
                <Play size={18} fill="currentColor" />
                Start Watching
              </Link>
              <Link
                to={`/anime/${featuredAnime.id}`}
                className="flex items-center gap-2 px-6 py-3 rounded-xl bg-secondary text-secondary-foreground font-semibold hover:bg-secondary/80 transition-colors"
              >
                <Info size={18} />
                Details
              </Link>
              <button className="flex items-center gap-2 p-3 rounded-xl bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors">
                <Plus size={18} />
              </button>
            </div>

            <div className="flex items-center gap-4 mt-6">
              {featuredAnime.genres.map((genre) => (
                <span key={genre} className="text-xs text-muted-foreground">
                  {genre}
                </span>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroBanner;
