import poster1 from "@/assets/anime-poster-1.jpg";
import poster2 from "@/assets/anime-poster-2.jpg";
import poster3 from "@/assets/anime-poster-3.jpg";
import poster4 from "@/assets/anime-poster-4.jpg";
import poster5 from "@/assets/anime-poster-5.jpg";
import poster6 from "@/assets/anime-poster-6.jpg";

export interface Episode {
  id: string;
  number: number;
  title: string;
  description: string;
  duration: string;
  thumbnail: string;
  releaseDate: string;
}

export interface Season {
  id: string;
  number: number;
  episodes: Episode[];
}

export interface Anime {
  id: string;
  title: string;
  japaneseTitle: string;
  poster: string;
  description: string;
  genres: string[];
  rating: string;
  score: number;
  year: number;
  status: string;
  studio: string;
  languages: string[];
  seasons: Season[];
}

const createEpisodes = (count: number, poster: string): Episode[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `ep-${i + 1}`,
    number: i + 1,
    title: `Episode ${i + 1}`,
    description: "An epic adventure unfolds as our heroes face new challenges and uncover hidden truths about their world.",
    duration: `${22 + Math.floor(Math.random() * 4)}m`,
    thumbnail: poster,
    releaseDate: `2025-${String(Math.floor(i / 4) + 1).padStart(2, "0")}-${String((i % 4) * 7 + 1).padStart(2, "0")}`,
  }));

export const animeList: Anime[] = [
  {
    id: "shadow-blade",
    title: "Shadow Blade Chronicles",
    japaneseTitle: "影刃クロニクル",
    poster: poster1,
    description: "In a world where darkness threatens to consume all, a lone samurai must master the forbidden shadow blade technique to protect those he loves. As ancient evils awaken, alliances are forged and broken in this epic tale of honor and sacrifice.",
    genres: ["Action", "Fantasy", "Drama"],
    rating: "TV-14",
    score: 9.2,
    year: 2025,
    status: "Airing",
    studio: "MAPPA",
    languages: ["Japanese", "English"],
    seasons: [{ id: "s1", number: 1, episodes: createEpisodes(12, poster1) }],
  },
  {
    id: "celestial-wings",
    title: "Celestial Wings",
    japaneseTitle: "天翼のセレスティア",
    poster: poster2,
    description: "A young girl discovers she holds the power of the celestial realm within her. As magical threats emerge, she must learn to harness her abilities while navigating the complexities of friendship and destiny.",
    genres: ["Fantasy", "Magic", "Slice of Life"],
    rating: "TV-PG",
    score: 8.7,
    year: 2025,
    status: "Airing",
    studio: "Kyoto Animation",
    languages: ["Japanese", "English", "Spanish"],
    seasons: [{ id: "s1", number: 1, episodes: createEpisodes(13, poster2) }],
  },
  {
    id: "neo-genesis",
    title: "Neo Genesis: Iron Requiem",
    japaneseTitle: "ネオジェネシス",
    poster: poster3,
    description: "In the neon-drenched streets of Neo Tokyo, a rogue mecha pilot uncovers a conspiracy that could destroy the last bastions of humanity. With his sentient mech partner, he must fight through corporate armies and rogue AI.",
    genres: ["Sci-Fi", "Mecha", "Action"],
    rating: "TV-MA",
    score: 9.0,
    year: 2024,
    status: "Completed",
    studio: "Sunrise",
    languages: ["Japanese", "English"],
    seasons: [
      { id: "s1", number: 1, episodes: createEpisodes(12, poster3) },
      { id: "s2", number: 2, episodes: createEpisodes(12, poster3) },
    ],
  },
  {
    id: "golden-quest",
    title: "The Golden Quest",
    japaneseTitle: "黄金の冒険",
    poster: poster4,
    description: "A young adventurer sets out on a journey through enchanted forests and ancient ruins to find the legendary Golden Sword. Along the way, he discovers the true meaning of courage and friendship.",
    genres: ["Adventure", "Fantasy", "Comedy"],
    rating: "TV-PG",
    score: 8.4,
    year: 2025,
    status: "Airing",
    studio: "A-1 Pictures",
    languages: ["Japanese", "English", "French"],
    seasons: [{ id: "s1", number: 1, episodes: createEpisodes(24, poster4) }],
  },
  {
    id: "sakura-promises",
    title: "Sakura Promises",
    japaneseTitle: "桜の約束",
    poster: poster5,
    description: "Two high school students make a promise under the cherry blossoms that will change their lives forever. A heartwarming story of first love, growing up, and the bittersweet beauty of fleeting moments.",
    genres: ["Romance", "Drama", "Slice of Life"],
    rating: "TV-PG",
    score: 8.9,
    year: 2025,
    status: "Airing",
    studio: "CloverWorks",
    languages: ["Japanese", "English"],
    seasons: [{ id: "s1", number: 1, episodes: createEpisodes(12, poster5) }],
  },
  {
    id: "demon-hunter",
    title: "Demon Hunter: Crimson Night",
    japaneseTitle: "鬼狩り 紅夜",
    poster: poster6,
    description: "When demons begin crossing into the mortal realm, an ancient order of hunters is called upon to defend humanity. But the greatest threat may come from within their own ranks.",
    genres: ["Action", "Horror", "Supernatural"],
    rating: "TV-MA",
    score: 9.4,
    year: 2024,
    status: "Completed",
    studio: "ufotable",
    languages: ["Japanese", "English", "Portuguese"],
    seasons: [
      { id: "s1", number: 1, episodes: createEpisodes(26, poster6) },
      { id: "s2", number: 2, episodes: createEpisodes(12, poster6) },
    ],
  },
];

export const getAnimeById = (id: string) => animeList.find((a) => a.id === id);

export const featuredAnime = animeList[0];
export const trendingAnime = animeList.slice(0, 6);
export const newReleases = animeList.filter((a) => a.status === "Airing");
export const completedAnime = animeList.filter((a) => a.status === "Completed");
