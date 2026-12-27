-- QA-02: the dashboard read reading_analytics directly, which the privacy
-- migrations (0000 and 0003) revoked, so /dashboard showed 403 and empty
-- widgets. Expose aggregates only — no session ids, no per-visitor rows.
CREATE OR REPLACE FUNCTION public.get_reading_stats(p_days integer DEFAULT 30)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
WITH scoped AS (
  SELECT post_id, session_id, scroll_depth, time_on_page, section_id, created_at
    FROM public.reading_analytics
   WHERE created_at >= now() - (greatest(coalesce(p_days, 30), 1) || ' days')::interval
)
SELECT jsonb_build_object(
  'total', (SELECT count(*) FROM scoped),
  'uniqueSessions', (SELECT count(DISTINCT session_id) FROM scoped),
  'avgTime', COALESCE((SELECT round(avg(time_on_page)) FROM scoped), 0),
  'avgScroll', COALESCE((SELECT round(avg(scroll_depth)) FROM scoped), 0),
  'completionRate', COALESCE((
    SELECT round(100.0 * count(*) FILTER (WHERE scroll_depth >= 80) / NULLIF(count(*), 0))
      FROM scoped
  ), 0),
  'daily', COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'day', to_char(d.day, 'YYYY-MM-DD'),
      'views', d.views,
      'avgTime', d.avg_time
    ) ORDER BY d.day)
    FROM (
      SELECT date_trunc('day', created_at) AS day,
             count(*) AS views,
             round(avg(time_on_page)) AS avg_time
        FROM scoped
       GROUP BY 1
    ) d
  ), '[]'::jsonb),
  'sections', COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'section', s.section_id,
      'views', s.views,
      'avgScroll', s.avg_scroll
    ) ORDER BY s.views DESC)
    FROM (
      SELECT section_id, count(*) AS views, round(avg(scroll_depth)) AS avg_scroll
        FROM scoped
       WHERE section_id IS NOT NULL
       GROUP BY 1
       ORDER BY count(*) DESC
       LIMIT 10
    ) s
  ), '[]'::jsonb),
  'posts', COALESCE((
    SELECT jsonb_agg(jsonb_build_object(
      'postId', p.post_id,
      'views', p.views,
      'avgTime', p.avg_time,
      'avgScroll', p.avg_scroll
    ) ORDER BY p.views DESC)
    FROM (
      SELECT post_id,
             count(*) AS views,
             round(avg(time_on_page)) AS avg_time,
             round(avg(scroll_depth)) AS avg_scroll
        FROM scoped
       GROUP BY 1
       ORDER BY count(*) DESC
       LIMIT 10
    ) p
  ), '[]'::jsonb)
);
$$;

REVOKE ALL ON FUNCTION public.get_reading_stats(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_reading_stats(integer) TO authenticated;
