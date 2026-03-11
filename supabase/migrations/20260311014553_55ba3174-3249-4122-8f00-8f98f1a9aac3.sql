ALTER TABLE public.anime_episodes ADD COLUMN IF NOT EXISTS skip_intro_start integer DEFAULT NULL;
ALTER TABLE public.anime_episodes ADD COLUMN IF NOT EXISTS skip_intro_end integer DEFAULT NULL;