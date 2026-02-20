import { ChevronRight } from "lucide-react";
import AnimeCard from "./AnimeCard";
import type { Anime } from "@/data/animeData";

interface AnimeRowProps {
  title: string;
  anime: Anime[];
}

const AnimeRow = ({ title, anime }: AnimeRowProps) => {
  return (
    <section className="py-8">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-xl md:text-2xl font-bold text-foreground">{title}</h2>
          <button className="flex items-center gap-1 text-sm text-primary hover:text-primary/80 transition-colors font-medium">
            View All <ChevronRight size={16} />
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 md:gap-6">
          {anime.map((a, i) => (
            <AnimeCard key={a.id} anime={a} index={i} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default AnimeRow;
