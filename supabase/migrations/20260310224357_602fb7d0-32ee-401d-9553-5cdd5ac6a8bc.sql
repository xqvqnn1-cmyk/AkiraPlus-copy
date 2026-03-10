
-- Drop ALL existing restrictive policies and recreate as PERMISSIVE

-- anime_series
DROP POLICY IF EXISTS "Anyone can view anime" ON public.anime_series;
DROP POLICY IF EXISTS "Admins can insert anime" ON public.anime_series;
DROP POLICY IF EXISTS "Admins can update anime" ON public.anime_series;
DROP POLICY IF EXISTS "Admins can delete anime" ON public.anime_series;

CREATE POLICY "Anyone can view anime" ON public.anime_series FOR SELECT USING (true);
CREATE POLICY "Admins can insert anime" ON public.anime_series FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update anime" ON public.anime_series FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete anime" ON public.anime_series FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

-- anime_seasons
DROP POLICY IF EXISTS "Anyone can view seasons" ON public.anime_seasons;
DROP POLICY IF EXISTS "Admins can insert seasons" ON public.anime_seasons;
DROP POLICY IF EXISTS "Admins can update seasons" ON public.anime_seasons;
DROP POLICY IF EXISTS "Admins can delete seasons" ON public.anime_seasons;

CREATE POLICY "Anyone can view seasons" ON public.anime_seasons FOR SELECT USING (true);
CREATE POLICY "Admins can insert seasons" ON public.anime_seasons FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update seasons" ON public.anime_seasons FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete seasons" ON public.anime_seasons FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

-- anime_episodes
DROP POLICY IF EXISTS "Anyone can view episodes" ON public.anime_episodes;
DROP POLICY IF EXISTS "Admins can insert episodes" ON public.anime_episodes;
DROP POLICY IF EXISTS "Admins can update episodes" ON public.anime_episodes;
DROP POLICY IF EXISTS "Admins can delete episodes" ON public.anime_episodes;

CREATE POLICY "Anyone can view episodes" ON public.anime_episodes FOR SELECT USING (true);
CREATE POLICY "Admins can insert episodes" ON public.anime_episodes FOR INSERT TO authenticated WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update episodes" ON public.anime_episodes FOR UPDATE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete episodes" ON public.anime_episodes FOR DELETE TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

-- profiles
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;

CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- user_roles
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;

CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

-- watch_history
DROP POLICY IF EXISTS "Users can view own history" ON public.watch_history;
DROP POLICY IF EXISTS "Users can insert history" ON public.watch_history;
DROP POLICY IF EXISTS "Users can update history" ON public.watch_history;

CREATE POLICY "Users can view own history" ON public.watch_history FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert history" ON public.watch_history FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update history" ON public.watch_history FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- watchlist
DROP POLICY IF EXISTS "Users can view own watchlist" ON public.watchlist;
DROP POLICY IF EXISTS "Users can add to watchlist" ON public.watchlist;
DROP POLICY IF EXISTS "Users can remove from watchlist" ON public.watchlist;

CREATE POLICY "Users can view own watchlist" ON public.watchlist FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can add to watchlist" ON public.watchlist FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can remove from watchlist" ON public.watchlist FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Storage: videos bucket
DROP POLICY IF EXISTS "Admins can upload videos" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update videos" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete videos" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view videos" ON storage.objects;
DROP POLICY IF EXISTS "admin_upload_videos" ON storage.objects;
DROP POLICY IF EXISTS "admin_update_videos" ON storage.objects;
DROP POLICY IF EXISTS "admin_delete_videos" ON storage.objects;
DROP POLICY IF EXISTS "public_read_videos" ON storage.objects;
DROP POLICY IF EXISTS "authenticated_read_videos" ON storage.objects;

CREATE POLICY "public_read_videos" ON storage.objects FOR SELECT USING (bucket_id = 'videos');
CREATE POLICY "admin_upload_videos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'videos' AND public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "admin_update_videos" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'videos' AND public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "admin_delete_videos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'videos' AND public.has_role(auth.uid(), 'admin'::public.app_role));

-- Storage: thumbnails bucket
DROP POLICY IF EXISTS "Admins can upload thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "admin_upload_thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "admin_update_thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "admin_delete_thumbnails" ON storage.objects;
DROP POLICY IF EXISTS "public_read_thumbnails" ON storage.objects;

CREATE POLICY "public_read_thumbnails" ON storage.objects FOR SELECT USING (bucket_id = 'thumbnails');
CREATE POLICY "admin_upload_thumbnails" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'thumbnails' AND public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "admin_update_thumbnails" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'thumbnails' AND public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "admin_delete_thumbnails" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'thumbnails' AND public.has_role(auth.uid(), 'admin'::public.app_role));
