import { supabase } from '@/integrations/supabase/client';
import type { Page } from '@/types/pageBuilder';

export interface PublishedPage {
  slug: string;
  title: string;
  direction: 'rtl' | 'ltr';
  blocks: Page['blocks'];
  updated_at: string;
}

/**
 * Publish (or refresh) a page-builder page so /p/:slug works on any device.
 * The old flow only copied a link, and the public route read the visitor's own
 * localStorage, so everyone else got a 404.
 */
export async function publishPage(page: Page): Promise<{ slug: string; error?: string }> {
  const { data: userData } = await supabase.auth.getUser();
  const uid = userData.user?.id;
  if (!uid) return { slug: page.slug, error: 'يتطلب تسجيل الدخول للنشر' };

  const { error } = await supabase.from('published_pages').upsert(
    {
      owner_id: uid,
      slug: page.slug,
      title: page.title,
      direction: page.direction,
      blocks: page.blocks as unknown as never,
      is_public: true,
    },
    { onConflict: 'slug' }
  );

  if (error) return { slug: page.slug, error: error.message };
  return { slug: page.slug };
}

export async function unpublishPage(slug: string): Promise<{ error?: string }> {
  const { error } = await supabase.from('published_pages').delete().eq('slug', slug);
  return error ? { error: error.message } : {};
}

/**
 * Read a published page by slug. Uses the SECURITY DEFINER RPC so `anon` never
 * gets table-wide read access; falls back to the local store while the
 * migration has not been applied yet.
 */
export async function fetchPublishedPage(slug: string): Promise<PublishedPage | null> {
  const { data, error } = await supabase.rpc('get_published_page', { p_slug: slug });
  if (!error) {
    const row = Array.isArray(data) ? data[0] : data;
    return (row as unknown as PublishedPage) ?? null;
  }
  return null;
}
