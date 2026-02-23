
-- Fix watchlist RLS policies: drop restrictive, create permissive
DROP POLICY IF EXISTS "Users can add to watchlist" ON public.watchlist;
DROP POLICY IF EXISTS "Users can remove from watchlist" ON public.watchlist;
DROP POLICY IF EXISTS "Users can view own watchlist" ON public.watchlist;

CREATE POLICY "Users can view own watchlist" ON public.watchlist
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can add to watchlist" ON public.watchlist
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove from watchlist" ON public.watchlist
  FOR DELETE USING (auth.uid() = user_id);

-- Also fix watch_history policies while we're at it
DROP POLICY IF EXISTS "Users can insert history" ON public.watch_history;
DROP POLICY IF EXISTS "Users can update history" ON public.watch_history;
DROP POLICY IF EXISTS "Users can view own history" ON public.watch_history;

CREATE POLICY "Users can view own history" ON public.watch_history
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert history" ON public.watch_history
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update history" ON public.watch_history
  FOR UPDATE USING (auth.uid() = user_id);
