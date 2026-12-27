DROP POLICY IF EXISTS "Authenticated read reading analytics" ON public.reading_analytics;
REVOKE SELECT ON public.reading_analytics FROM anon, authenticated;