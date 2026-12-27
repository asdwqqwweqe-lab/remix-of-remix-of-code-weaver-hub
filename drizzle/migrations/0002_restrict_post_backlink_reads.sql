DROP POLICY IF EXISTS "Public read backlinks" ON public.post_backlinks;
REVOKE SELECT ON public.post_backlinks FROM anon;
CREATE POLICY "Users read own backlinks"
  ON public.post_backlinks FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id);