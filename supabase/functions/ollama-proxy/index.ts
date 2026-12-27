import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { corsHeadersFor, rateLimit } from '../_shared/http.ts';


const OLLAMA_HOST = 'https://ollama.com';

/**
 * Ollama keys used to be written to `ollama_keys.encrypted_key` as plain text
 * (the column name promised encryption that never happened). They are now
 * encrypted with AES-GCM using KEYS_ENCRYPTION_SECRET. Rows written before the
 * change have no `enc:v1:` prefix and are still read as-is, so nothing breaks
 * until each key is re-saved.
 */
const KEY_PREFIX = 'enc:v1:';
const ENC_SECRET = Deno.env.get('KEYS_ENCRYPTION_SECRET') ?? '';

async function cryptoKey(): Promise<CryptoKey | null> {
  if (!ENC_SECRET) return null;
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ENC_SECRET));
  return crypto.subtle.importKey('raw', digest, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
}

const b64 = (buf: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function encryptKey(plain: string): Promise<string> {
  const key = await cryptoKey();
  if (!key) return plain; // no secret configured yet — keep legacy behaviour
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const cipher = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(plain)
  );
  return `${KEY_PREFIX}${b64(iv.buffer)}:${b64(cipher)}`;
}

async function decryptKey(stored: string): Promise<string> {
  if (!stored.startsWith(KEY_PREFIX)) return stored; // legacy plaintext row
  const key = await cryptoKey();
  if (!key) throw new Error('KEYS_ENCRYPTION_SECRET غير مضبوط — تعذّر فك تشفير المفتاح');
  const [, , ivPart, cipherPart] = stored.split(':');
  const plain = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: unb64(ivPart) },
    key,
    unb64(cipherPart)
  );
  return new TextDecoder().decode(plain);
}

interface OllamaRequest {
  action: 'chat' | 'test' | 'list-keys' | 'add-key' | 'delete-key' | 'update-key';
  messages?: Array<{ role: string; content: string }>;
  model?: string;
  stream?: boolean;
  keyId?: string;
  keyName?: string;
  keyValue?: string;
  isActive?: boolean;
}

Deno.serve(async (req) => {
  const corsHeaders = corsHeadersFor(req);
  const limited = rateLimit(req);
  if (limited) return limited;
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Get auth token from request
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      return new Response(
        JSON.stringify({ error: 'يجب تسجيل الدخول أولاً' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create Supabase client with user's auth header for getClaims
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });
    
    // Verify the user's token using getClaims
    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: authError } = await supabaseAuth.auth.getClaims(token);
    
    if (authError || !claimsData?.claims?.sub) {
      console.error('Auth error:', authError);
      return new Response(
        JSON.stringify({ error: 'جلسة غير صالحة' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const userId = claimsData.claims.sub as string;

    // Parse request body
    const body: OllamaRequest = await req.json();
    const { action } = body;

    // Create service role client for database operations
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Handle different actions
    switch (action) {
      case 'list-keys': {
        const { data: keys, error } = await supabase
          .from('ollama_keys')
          .select('id, name, is_active, fail_count, last_used, created_at')
          .eq('user_id', userId)
          .order('created_at', { ascending: false });

        if (error) {
          return new Response(
            JSON.stringify({ error: error.message }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        return new Response(
          JSON.stringify({ keys }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'add-key': {
        const { keyName, keyValue } = body;
        if (!keyName || !keyValue) {
          return new Response(
            JSON.stringify({ error: 'اسم المفتاح وقيمته مطلوبان' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Test the key first
        const testResult = await testOllamaKey(keyValue);
        if (!testResult.success) {
          return new Response(
            JSON.stringify({ error: `فشل اختبار المفتاح: ${testResult.error}` }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const { data: newKey, error } = await supabase
          .from('ollama_keys')
          .insert({
            user_id: userId,
            name: keyName,
            encrypted_key: await encryptKey(keyValue),
            is_active: true,
            fail_count: 0,
          })
          .select('id, name, is_active, fail_count, created_at')
          .single();

        if (error) {
          return new Response(
            JSON.stringify({ error: error.message }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        return new Response(
          JSON.stringify({ key: newKey, model: testResult.model }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'delete-key': {
        const { keyId } = body;
        if (!keyId) {
          return new Response(
            JSON.stringify({ error: 'معرف المفتاح مطلوب' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const { error } = await supabase
          .from('ollama_keys')
          .delete()
          .eq('id', keyId)
          .eq('user_id', userId);

        if (error) {
          return new Response(
            JSON.stringify({ error: error.message }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'update-key': {
        const { keyId, keyName, isActive } = body;
        if (!keyId) {
          return new Response(
            JSON.stringify({ error: 'معرف المفتاح مطلوب' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const updates: Record<string, unknown> = {};
        if (keyName !== undefined) updates.name = keyName;
        if (isActive !== undefined) updates.is_active = isActive;

        const { error } = await supabase
          .from('ollama_keys')
          .update(updates)
          .eq('id', keyId)
          .eq('user_id', userId);

        if (error) {
          return new Response(
            JSON.stringify({ error: error.message }),
            { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        return new Response(
          JSON.stringify({ success: true }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'test': {
        const { keyValue } = body;
        if (!keyValue) {
          return new Response(
            JSON.stringify({ error: 'قيمة المفتاح مطلوبة' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const result = await testOllamaKey(keyValue);
        return new Response(
          JSON.stringify(result),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'chat': {
        const { messages, model, stream } = body;
        if (!messages || messages.length === 0) {
          return new Response(
            JSON.stringify({ error: 'الرسائل مطلوبة' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Get active keys for this user
        const { data: keys, error: keysError } = await supabase
          .from('ollama_keys')
          .select('id, encrypted_key, fail_count')
          .eq('user_id', userId)
          .eq('is_active', true)
          .lt('fail_count', 4)
          .order('fail_count', { ascending: true });

        if (keysError || !keys || keys.length === 0) {
          return new Response(
            JSON.stringify({ error: 'لا توجد مفاتيح Ollama متاحة. يرجى إضافة مفتاح في الإعدادات.' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        const modelToUse = model || 'gemini-3-flash-preview:cloud';

        // Try each key
        for (const keyData of keys) {
          let plainKey: string;
          try {
            plainKey = await decryptKey(keyData.encrypted_key);
          } catch (e) {
            console.error(`Key ${keyData.id} cannot be decrypted:`, e);
            continue;
          }
          try {
            if (stream) {
              // Streaming response
              const response = await fetch(`${OLLAMA_HOST}/api/chat`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${plainKey}`,
                },
                body: JSON.stringify({
                  model: modelToUse,
                  messages,
                  stream: true,
                }),
              });

              if (!response.ok) {
                await markKeyFailed(supabase, keyData.id, keyData.fail_count);
                continue;
              }

              // Reset fail count on success
              await resetKeyFailCount(supabase, keyData.id);

              // Return streaming response
              return new Response(response.body, {
                headers: {
                  ...corsHeaders,
                  'Content-Type': 'application/x-ndjson',
                  'Transfer-Encoding': 'chunked',
                },
              });
            } else {
              // Non-streaming response
              const response = await fetch(`${OLLAMA_HOST}/api/chat`, {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  'Authorization': `Bearer ${plainKey}`,
                },
                body: JSON.stringify({
                  model: modelToUse,
                  messages,
                  stream: false,
                }),
              });

              if (!response.ok) {
                await markKeyFailed(supabase, keyData.id, keyData.fail_count);
                continue;
              }

              const data = await response.json();

              if (data.error) {
                await markKeyFailed(supabase, keyData.id, keyData.fail_count);
                continue;
              }

              // Reset fail count and update last_used on success
              await resetKeyFailCount(supabase, keyData.id);

              return new Response(
                JSON.stringify({
                  success: true,
                  content: data.message?.content || '',
                  model: data.model,
                }),
                { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
              );
            }
          } catch (error) {
            console.error(`Key ${keyData.id} failed:`, error);
            await markKeyFailed(supabase, keyData.id, keyData.fail_count);
            continue;
          }
        }

        return new Response(
          JSON.stringify({ error: 'فشلت جميع مفاتيح Ollama. يرجى التحقق من المفاتيح.' }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: 'إجراء غير معروف' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }
  } catch (error) {
    console.error('Ollama proxy error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'خطأ غير متوقع' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

async function testOllamaKey(key: string): Promise<{ success: boolean; error?: string; model?: string }> {
  try {
    const response = await fetch(`${OLLAMA_HOST}/api/chat`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: 'gemini-3-flash-preview:cloud',
        messages: [{ role: 'user', content: 'Hi' }],
        stream: false,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      return { success: false, error: `HTTP ${response.status}: ${errorText}` };
    }

    const data = await response.json();

    if (data.error) {
      return { success: false, error: data.error };
    }

    return { success: true, model: data.model || 'gemini-3-flash-preview:cloud' };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'خطأ غير معروف' };
  }
}

async function markKeyFailed(supabase: any, keyId: string, currentFailCount: number) {
  await supabase
    .from('ollama_keys')
    .update({ fail_count: currentFailCount + 1 })
    .eq('id', keyId);
}

async function resetKeyFailCount(supabase: any, keyId: string) {
  await supabase
    .from('ollama_keys')
    .update({ fail_count: 0, last_used: new Date().toISOString() })
    .eq('id', keyId);
}
