
-- Drop all restrictive policies on anime_series, anime_seasons, anime_episodes and recreate as PERMISSIVE

-- anime_series
DROP POLICY IF EXISTS "Anyone can view anime" ON public.anime_series;
DROP POLICY IF EXISTS "Admins can insert anime" ON public.anime_series;
DROP POLICY IF EXISTS "Admins can update anime" ON public.anime_series;
DROP POLICY IF EXISTS "Admins can delete anime" ON public.anime_series;

CREATE POLICY "Anyone can view anime" ON public.anime_series FOR SELECT USING (true);
CREATE POLICY "Admins can insert anime" ON public.anime_series FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update anime" ON public.anime_series FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete anime" ON public.anime_series FOR DELETE USING (has_role(auth.uid(), 'admin'::app_role));

-- anime_seasons
DROP POLICY IF EXISTS "Anyone can view seasons" ON public.anime_seasons;
DROP POLICY IF EXISTS "Admins can insert seasons" ON public.anime_seasons;
DROP POLICY IF EXISTS "Admins can update seasons" ON public.anime_seasons;
DROP POLICY IF EXISTS "Admins can delete seasons" ON public.anime_seasons;

CREATE POLICY "Anyone can view seasons" ON public.anime_seasons FOR SELECT USING (true);
CREATE POLICY "Admins can insert seasons" ON public.anime_seasons FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update seasons" ON public.anime_seasons FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete seasons" ON public.anime_seasons FOR DELETE USING (has_role(auth.uid(), 'admin'::app_role));

-- anime_episodes
DROP POLICY IF EXISTS "Anyone can view episodes" ON public.anime_episodes;
DROP POLICY IF EXISTS "Admins can insert episodes" ON public.anime_episodes;
DROP POLICY IF EXISTS "Admins can update episodes" ON public.anime_episodes;
DROP POLICY IF EXISTS "Admins can delete episodes" ON public.anime_episodes;

CREATE POLICY "Anyone can view episodes" ON public.anime_episodes FOR SELECT USING (true);
CREATE POLICY "Admins can insert episodes" ON public.anime_episodes FOR INSERT WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can update episodes" ON public.anime_episodes FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins can delete episodes" ON public.anime_episodes FOR DELETE USING (has_role(auth.uid(), 'admin'::app_role));

-- Also fix user_roles, profiles, watch_history, watchlist
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own history" ON public.watch_history;
DROP POLICY IF EXISTS "Users can insert history" ON public.watch_history;
DROP POLICY IF EXISTS "Users can update history" ON public.watch_history;
CREATE POLICY "Users can view own history" ON public.watch_history FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert history" ON public.watch_history FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update history" ON public.watch_history FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view own watchlist" ON public.watchlist;
DROP POLICY IF EXISTS "Users can add to watchlist" ON public.watchlist;
DROP POLICY IF EXISTS "Users can remove from watchlist" ON public.watchlist;
CREATE POLICY "Users can view own watchlist" ON public.watchlist FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can add to watchlist" ON public.watchlist FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can remove from watchlist" ON public.watchlist FOR DELETE USING (auth.uid() = user_id);
