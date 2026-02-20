
-- Anime series table (admin-managed)
CREATE TABLE public.anime_series (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  japanese_title TEXT,
  description TEXT,
  poster_url TEXT,
  genres TEXT[] DEFAULT '{}',
  rating TEXT DEFAULT 'TV-PG',
  score NUMERIC(3,1) DEFAULT 0,
  year INTEGER,
  status TEXT DEFAULT 'Airing',
  studio TEXT,
  languages TEXT[] DEFAULT '{Japanese}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.anime_series ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view anime" ON public.anime_series FOR SELECT USING (true);
CREATE POLICY "Admins can insert anime" ON public.anime_series FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update anime" ON public.anime_series FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete anime" ON public.anime_series FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_anime_series_updated_at
  BEFORE UPDATE ON public.anime_series
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Seasons table
CREATE TABLE public.anime_seasons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  anime_id UUID NOT NULL REFERENCES public.anime_series(id) ON DELETE CASCADE,
  season_number INTEGER NOT NULL DEFAULT 1,
  title TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (anime_id, season_number)
);

ALTER TABLE public.anime_seasons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view seasons" ON public.anime_seasons FOR SELECT USING (true);
CREATE POLICY "Admins can insert seasons" ON public.anime_seasons FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update seasons" ON public.anime_seasons FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete seasons" ON public.anime_seasons FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

-- Episodes table
CREATE TABLE public.anime_episodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  season_id UUID NOT NULL REFERENCES public.anime_seasons(id) ON DELETE CASCADE,
  episode_number INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  description TEXT,
  duration_minutes INTEGER DEFAULT 24,
  thumbnail_url TEXT,
  video_path TEXT,
  release_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (season_id, episode_number)
);

ALTER TABLE public.anime_episodes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view episodes" ON public.anime_episodes FOR SELECT USING (true);
CREATE POLICY "Admins can insert episodes" ON public.anime_episodes FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update episodes" ON public.anime_episodes FOR UPDATE USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete episodes" ON public.anime_episodes FOR DELETE USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_anime_episodes_updated_at
  BEFORE UPDATE ON public.anime_episodes
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Thumbnails bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('thumbnails', 'thumbnails', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Anyone can view thumbnails" ON storage.objects FOR SELECT USING (bucket_id = 'thumbnails');
CREATE POLICY "Admins can upload thumbnails" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'thumbnails' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete thumbnails" ON storage.objects FOR DELETE USING (bucket_id = 'thumbnails' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update thumbnails" ON storage.objects FOR UPDATE USING (bucket_id = 'thumbnails' AND public.has_role(auth.uid(), 'admin'));
