
-- User ratings table for 5-star rating system
CREATE TABLE public.anime_ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  anime_id uuid NOT NULL,
  rating smallint NOT NULL CHECK (rating >= 1 AND rating <= 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, anime_id)
);

ALTER TABLE public.anime_ratings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view ratings" ON public.anime_ratings FOR SELECT TO public USING (true);
CREATE POLICY "Users can insert own ratings" ON public.anime_ratings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own ratings" ON public.anime_ratings FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own ratings" ON public.anime_ratings FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Anime schedule table
CREATE TABLE public.anime_schedule (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  anime_id uuid NOT NULL,
  title text NOT NULL,
  episode_label text,
  air_date date NOT NULL,
  air_time time,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.anime_schedule ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view schedule" ON public.anime_schedule FOR SELECT TO public USING (true);
CREATE POLICY "Admins can insert schedule" ON public.anime_schedule FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update schedule" ON public.anime_schedule FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete schedule" ON public.anime_schedule FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

-- Function to get average rating for an anime
CREATE OR REPLACE FUNCTION public.get_anime_avg_rating(p_anime_id uuid)
RETURNS TABLE(avg_rating numeric, total_ratings bigint)
LANGUAGE sql STABLE
SET search_path = public
AS $$
  SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0) as avg_rating, COUNT(*) as total_ratings
  FROM public.anime_ratings
  WHERE anime_id = p_anime_id
$$;
