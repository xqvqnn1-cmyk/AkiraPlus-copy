import { Link } from "react-router-dom";
import { Star, Play } from "lucide-react";
import { motion } from "framer-motion";
import type { Anime } from "@/data/animeData";

interface AnimeCardProps {
  anime: Anime;
  index?: number;
}

const AnimeCard = ({ anime, index = 0 }: AnimeCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05, duration: 0.4 }}
    >
      <Link to={`/anime/${anime.id}`} className="group block anime-card-hover">
        <div className="relative aspect-[3/4] rounded-xl overflow-hidden card-shadow ring-1 ring-border/20">
          <img
            src={anime.poster}
            alt={anime.title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            loading="lazy"
          />
          {/* Glass overlay on hover */}
          <div className="absolute inset-0 bg-gradient-to-t from-background/90 via-background/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 backdrop-blur-[2px] flex items-end p-4">
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-full bg-primary/90 backdrop-blur-md text-primary-foreground text-xs font-semibold shadow-lg shadow-primary/20">
              <Play size={12} fill="currentColor" />
              Watch Now
            </div>
          </div>
          {/* Badge */}
          {anime.status === "Airing" && (
            <div className="absolute top-3 left-3 px-2.5 py-1 rounded-lg bg-primary/90 backdrop-blur-md text-primary-foreground text-[10px] font-bold uppercase tracking-wider shadow-lg">
              New
            </div>
          )}
          {/* Score glass pill */}
          <div className="absolute top-3 right-3 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-background/60 backdrop-blur-xl border border-border/30 text-xs font-semibold shadow-lg">
            <Star size={10} className="text-primary fill-primary" />
            {anime.score}
          </div>
        </div>
        <div className="mt-3 px-1">
          <h3 className="font-semibold text-sm text-foreground line-clamp-2 group-hover:text-primary transition-colors duration-300">
            {anime.title}
          </h3>
          <p className="text-xs text-muted-foreground mt-1">
            {anime.genres.slice(0, 2).join(" · ")} · {anime.year}
          </p>
        </div>
      </Link>
    </motion.div>
  );
};

export default AnimeCard;
