import { supabase } from '@/integrations/supabase/client';

export interface PostShareSnapshot {
  title: string;
  summary?: string;
  content: string;
  tags?: string[];
  mainLanguage?: string;
  updatedAt?: string;
  capturedAt?: string;
}

export type PublicShareResult =
  | { status: 'ok'; snapshot: PostShareSnapshot }
  | { status: 'not-found' }
  | { status: 'revoked' };

/**
 * Read one public post share by its token.
 *
 * Preferred path is the `get_public_share` RPC: it is SECURITY DEFINER, so it
 * can return the single row that matches the token without granting `anon`
 * table-wide SELECT (which let anyone list every share in the project), and it
 * increments the view counter server-side. Until that migration is applied the
 * function falls back to the previous table read so the page keeps working.
 */
export async function fetchPublicShare(token: string): Promise<PublicShareResult> {
  const { data, error } = await supabase.rpc('get_public_share', { p_token: token });

  if (!error) {
    const row = Array.isArray(data) ? data[0] : data;
    if (!row) return { status: 'not-found' };
    if (row.revoked) return { status: 'revoked' };
    return { status: 'ok', snapshot: row.snapshot as unknown as PostShareSnapshot };
  }

  const { data: fallback, error: fallbackError } = await supabase
    .from('public_post_shares')
    .select('snapshot, revoked')
    .eq('token', token)
    .maybeSingle();

  if (fallbackError || !fallback) return { status: 'not-found' };
  if (fallback.revoked) return { status: 'revoked' };
  return { status: 'ok', snapshot: fallback.snapshot as unknown as PostShareSnapshot };
}

export interface SharedDocRow {
  id: string;
  kind: 'note' | 'task' | 'mindmap' | 'markdown';
  title: string | null;
  content: any;
  share_token: string;
  updated_at: string;
}

/**
 * Read one shared doc by token (same reasoning as `fetchPublicShare`).
 * Returns `null` when the doc is missing, private or the token is wrong.
 */
export async function fetchSharedDoc(token: string): Promise<SharedDocRow | null> {
  const { data, error } = await supabase.rpc('get_shared_doc', { p_token: token });
  if (!error) {
    const row = Array.isArray(data) ? data[0] : data;
    return (row as SharedDocRow) ?? null;
  }

  const { data: fallback, error: fallbackError } = await supabase
    .from('shared_docs')
    .select('id, kind, title, content, share_token, updated_at, is_public')
    .eq('share_token', token)
    .eq('is_public', true)
    .maybeSingle();

  if (fallbackError || !fallback) return null;
  return fallback as unknown as SharedDocRow;
}
