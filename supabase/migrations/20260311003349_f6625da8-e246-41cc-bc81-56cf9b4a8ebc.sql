
-- Episode ads table
CREATE TABLE public.episode_ads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  episode_id uuid NOT NULL REFERENCES public.anime_episodes(id) ON DELETE CASCADE,
  trigger_at_seconds integer NOT NULL DEFAULT 0,
  duration_seconds integer NOT NULL DEFAULT 15,
  video_path text NOT NULL,
  title text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.episode_ads ENABLE ROW LEVEL SECURITY;

-- Anyone can view ads (needed for playback)
CREATE POLICY "Anyone can view episode ads" ON public.episode_ads
  FOR SELECT TO public USING (true);

-- Admins can manage ads
CREATE POLICY "Admins can insert episode ads" ON public.episode_ads
  FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update episode ads" ON public.episode_ads
  FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete episode ads" ON public.episode_ads
  FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
