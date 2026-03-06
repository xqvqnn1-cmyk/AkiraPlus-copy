
-- Fix ALL RLS policies: drop restrictive ones and recreate as permissive
-- Also add featured column to anime_series

-- Add featured column
ALTER TABLE public.anime_series ADD COLUMN IF NOT EXISTS featured boolean NOT NULL DEFAULT false;

-- ============ anime_series ============
DROP POLICY IF EXISTS "Anyone can view anime" ON public.anime_series;
DROP POLICY IF EXISTS "Admins can insert anime" ON public.anime_series;
DROP POLICY IF EXISTS "Admins can update anime" ON public.anime_series;
DROP POLICY IF EXISTS "Admins can delete anime" ON public.anime_series;

CREATE POLICY "Anyone can view anime" ON public.anime_series FOR SELECT USING (true);
CREATE POLICY "Admins can insert anime" ON public.anime_series FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update anime" ON public.anime_series FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete anime" ON public.anime_series FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============ anime_seasons ============
DROP POLICY IF EXISTS "Anyone can view seasons" ON public.anime_seasons;
DROP POLICY IF EXISTS "Admins can insert seasons" ON public.anime_seasons;
DROP POLICY IF EXISTS "Admins can update seasons" ON public.anime_seasons;
DROP POLICY IF EXISTS "Admins can delete seasons" ON public.anime_seasons;

CREATE POLICY "Anyone can view seasons" ON public.anime_seasons FOR SELECT USING (true);
CREATE POLICY "Admins can insert seasons" ON public.anime_seasons FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update seasons" ON public.anime_seasons FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete seasons" ON public.anime_seasons FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============ anime_episodes ============
DROP POLICY IF EXISTS "Anyone can view episodes" ON public.anime_episodes;
DROP POLICY IF EXISTS "Admins can insert episodes" ON public.anime_episodes;
DROP POLICY IF EXISTS "Admins can update episodes" ON public.anime_episodes;
DROP POLICY IF EXISTS "Admins can delete episodes" ON public.anime_episodes;

CREATE POLICY "Anyone can view episodes" ON public.anime_episodes FOR SELECT USING (true);
CREATE POLICY "Admins can insert episodes" ON public.anime_episodes FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update episodes" ON public.anime_episodes FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete episodes" ON public.anime_episodes FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============ user_roles ============
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- ============ profiles ============
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- ============ watch_history ============
DROP POLICY IF EXISTS "Users can view own history" ON public.watch_history;
DROP POLICY IF EXISTS "Users can insert history" ON public.watch_history;
DROP POLICY IF EXISTS "Users can update history" ON public.watch_history;

CREATE POLICY "Users can view own history" ON public.watch_history FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert history" ON public.watch_history FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update history" ON public.watch_history FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- ============ watchlist ============
DROP POLICY IF EXISTS "Users can view own watchlist" ON public.watchlist;
DROP POLICY IF EXISTS "Users can add to watchlist" ON public.watchlist;
DROP POLICY IF EXISTS "Users can remove from watchlist" ON public.watchlist;

CREATE POLICY "Users can view own watchlist" ON public.watchlist FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can add to watchlist" ON public.watchlist FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can remove from watchlist" ON public.watchlist FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ============ Storage policies ============
-- Videos bucket
DROP POLICY IF EXISTS "Admin upload videos" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete videos" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated read videos" ON storage.objects;
DROP POLICY IF EXISTS "Admin update videos" ON storage.objects;

CREATE POLICY "Admin upload videos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'videos' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin update videos" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'videos' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin delete videos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'videos' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Authenticated read videos" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'videos');

-- Thumbnails bucket
DROP POLICY IF EXISTS "Admin upload thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Public read thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Admin delete thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Admin update thumbnails" ON storage.objects;

CREATE POLICY "Admin upload thumbnails" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'thumbnails' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin update thumbnails" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'thumbnails' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admin delete thumbnails" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'thumbnails' AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Public read thumbnails" ON storage.objects FOR SELECT USING (bucket_id = 'thumbnails');
