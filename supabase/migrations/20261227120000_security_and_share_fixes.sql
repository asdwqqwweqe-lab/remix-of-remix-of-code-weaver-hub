-- Fix pack (code review, 2026-12-27)
-- 1) keep likes_count accurate on the shared library
-- 2) public shares readable by token only (no table-wide anon SELECT)
-- 3) restore EXECUTE on the helper used by the collab-room RLS policies
-- 4) tighten backlink policies so anonymous rows cannot be deleted by others

-- ---------------------------------------------------------------------------
-- 1) Shared library likes counter
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_shared_like_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.item_type = 'snippet' THEN
      UPDATE public.shared_snippets SET likes_count = likes_count + 1 WHERE id = NEW.item_id;
    ELSIF NEW.item_type = 'gallery' THEN
      UPDATE public.shared_gallery_items SET likes_count = likes_count + 1 WHERE id = NEW.item_id;
    END IF;
    RETURN NEW;
  ELSE
    IF OLD.item_type = 'snippet' THEN
      UPDATE public.shared_snippets SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = OLD.item_id;
    ELSIF OLD.item_type = 'gallery' THEN
      UPDATE public.shared_gallery_items SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = OLD.item_id;
    END IF;
    RETURN OLD;
  END IF;
END;
$$;

DROP TRIGGER IF EXISTS trg_shared_like_count ON public.shared_item_likes;
CREATE TRIGGER trg_shared_like_count
  AFTER INSERT OR DELETE ON public.shared_item_likes
  FOR EACH ROW EXECUTE FUNCTION public.sync_shared_like_count();

-- backfill so "الأكثر إعجاباً" sorting has real numbers from day one
UPDATE public.shared_snippets s
   SET likes_count = c.n
  FROM (
    SELECT item_id, count(*)::int AS n
      FROM public.shared_item_likes
     WHERE item_type = 'snippet'
     GROUP BY item_id
  ) c
 WHERE c.item_id = s.id;

UPDATE public.shared_snippets s
   SET likes_count = 0
 WHERE NOT EXISTS (
   SELECT 1 FROM public.shared_item_likes l
    WHERE l.item_id = s.id AND l.item_type = 'snippet'
 );

UPDATE public.shared_gallery_items g
   SET likes_count = c.n
  FROM (
    SELECT item_id, count(*)::int AS n
      FROM public.shared_item_likes
     WHERE item_type = 'gallery'
     GROUP BY item_id
  ) c
 WHERE c.item_id = g.id;

UPDATE public.shared_gallery_items g
   SET likes_count = 0
 WHERE NOT EXISTS (
   SELECT 1 FROM public.shared_item_likes l
    WHERE l.item_id = g.id AND l.item_type = 'gallery'
 );

-- ---------------------------------------------------------------------------
-- 2) Public post shares: readable by token only
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can read non-revoked shares" ON public.public_post_shares;
REVOKE SELECT ON public.public_post_shares FROM anon;

CREATE OR REPLACE FUNCTION public.get_public_share(p_token text)
RETURNS TABLE (snapshot jsonb, revoked boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  row_data public.public_post_shares%ROWTYPE;
BEGIN
  SELECT * INTO row_data
    FROM public.public_post_shares s
   WHERE s.token = p_token
   LIMIT 1;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF NOT row_data.revoked THEN
    UPDATE public.public_post_shares s
       SET view_count = s.view_count + 1
     WHERE s.id = row_data.id;
  END IF;

  snapshot := row_data.snapshot;
  revoked := row_data.revoked;
  RETURN NEXT;
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_share(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_share(text) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3) Shared docs: readable by token only (live updates travel over Broadcast)
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Anyone can view public shared docs" ON public.shared_docs;
REVOKE SELECT ON public.shared_docs FROM anon;

CREATE OR REPLACE FUNCTION public.get_shared_doc(p_token text)
RETURNS TABLE (
  id uuid,
  kind text,
  title text,
  content jsonb,
  share_token text,
  updated_at timestamptz
)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT d.id, d.kind, d.title, d.content, d.share_token, d.updated_at
    FROM public.shared_docs d
   WHERE d.share_token = p_token
     AND d.is_public = true
   LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_shared_doc(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_shared_doc(text) TO anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4) Collab rooms: the RLS policies call this SECURITY DEFINER helper, so the
--    querying role needs EXECUTE on it. The earlier migration revoked it from
--    `authenticated`, which made every room-note query fail with 42501.
-- ---------------------------------------------------------------------------
GRANT EXECUTE ON FUNCTION public.is_room_member(uuid, uuid, text) TO authenticated;

-- ---------------------------------------------------------------------------
-- 5) Backlinks: only the owner may insert or delete their own rows
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Users insert own backlinks" ON public.post_backlinks;
CREATE POLICY "Users insert own backlinks"
  ON public.post_backlinks FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users delete own backlinks" ON public.post_backlinks;
CREATE POLICY "Users delete own backlinks"
  ON public.post_backlinks FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- ---------------------------------------------------------------------------
-- 6) Dashboard analytics (QA-02): `anon` lost SELECT on reading_analytics in
--    20260703, which made /dashboard fail with 403 for every visitor. Reading
--    the aggregate is now allowed for signed-in users only.
-- ---------------------------------------------------------------------------
GRANT SELECT ON public.reading_analytics TO authenticated;

DROP POLICY IF EXISTS "Authenticated read reading analytics" ON public.reading_analytics;
CREATE POLICY "Authenticated read reading analytics"
  ON public.reading_analytics FOR SELECT
  TO authenticated
  USING (true);

-- ---------------------------------------------------------------------------
-- 7) Public page-builder pages (/p/:slug)
--    The public route used to read the visitor's localStorage, so a shared page
--    404'd on every other device. Pages are now published to the database and
--    read by slug through a SECURITY DEFINER function (no table-wide anon read).
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.published_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL,
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  direction text NOT NULL DEFAULT 'rtl',
  blocks jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_public boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.published_pages TO authenticated;
GRANT ALL ON public.published_pages TO service_role;

ALTER TABLE public.published_pages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Owners manage published pages" ON public.published_pages;
CREATE POLICY "Owners manage published pages"
  ON public.published_pages FOR ALL
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

DROP TRIGGER IF EXISTS published_pages_updated_at ON public.published_pages;
CREATE TRIGGER published_pages_updated_at
  BEFORE UPDATE ON public.published_pages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.get_published_page(p_slug text)
RETURNS TABLE (slug text, title text, direction text, blocks jsonb, updated_at timestamptz)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.slug, p.title, p.direction, p.blocks, p.updated_at
    FROM public.published_pages p
   WHERE p.slug = p_slug
     AND p.is_public = true
   LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_published_page(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_published_page(text) TO anon, authenticated;
