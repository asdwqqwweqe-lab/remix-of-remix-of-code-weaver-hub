import { useSettingsStore } from '@/store/settingsStore';

/**
 * Groq Cloud (https://console.groq.com) speaks the OpenAI chat-completions
 * dialect, so this file mirrors the OpenRouter client: several keys, failover
 * after three failures, and a streaming variant over the same endpoint.
 *
 * Model ids verified against https://console.groq.com/docs/models
 */

export const GROQ_API_BASE = 'https://api.groq.com/openai/v1';
export const GROQ_KEYS_URL = 'https://console.groq.com/keys';
export const GROQ_DOCS_URL = 'https://console.groq.com/docs/models';

export interface GroqChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export const GROQ_MODELS = [
  { value: 'openai/gpt-oss-120b', label: 'OpenAI GPT-OSS 120B', category: 'OpenAI', tier: 'production' },
  { value: 'openai/gpt-oss-20b', label: 'OpenAI GPT-OSS 20B', category: 'OpenAI', tier: 'production' },
  { value: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile', category: 'Meta', tier: 'production' },
  { value: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant', category: 'Meta', tier: 'production' },
  { value: 'qwen/qwen3.8-27b', label: 'Qwen3.8 27B', category: 'Qwen', tier: 'preview' },
] as const;

export const GROQ_DEFAULT_MODEL = 'openai/gpt-oss-120b';

interface GroqCompletion {
  choices?: { message?: { content?: string } }[];
  error?: { message?: string };
}

function groqErrorText(status: number, body: string): string {
  if (status === 401) return 'Groq rejected the key (401)';
  if (status === 429) return 'Groq rate limit reached (429)';
  if (status === 404) return 'Groq model not found (404)';
  const trimmed = body.trim().slice(0, 200);
  return trimmed || `Groq request failed (${status})`;
}

/**
 * Call Groq with the first working key. Keys that fail three times are skipped.
 */
export async function callGroq(
  messages: GroqChatMessage[],
  model?: string
): Promise<{ success: boolean; content?: string; error?: string }> {
  const store = useSettingsStore.getState();
  const keys = (store.settings.groqKeys || []).filter((k) => k.failCount < 3);

  if (keys.length === 0) {
    return { success: false, error: 'No Groq API key available. Add one in Settings.' };
  }

  const modelToUse = model || store.settings.defaultGroqModel || GROQ_DEFAULT_MODEL;

  for (const keyData of keys) {
    try {
      const response = await fetch(`${GROQ_API_BASE}/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${keyData.key}`,
        },
        body: JSON.stringify({ model: modelToUse, messages }),
      });

      if (!response.ok) {
        const body = await response.text();
        console.error(`Groq key ${keyData.name} failed:`, body);
        store.markGroqKeyFailed(keyData.id);
        continue;
      }

      const data: GroqCompletion = await response.json();
      if (data.error?.message) {
        console.error(`Groq key ${keyData.name} returned an error:`, data.error.message);
        store.markGroqKeyFailed(keyData.id);
        continue;
      }

      store.resetGroqKeyFailCount(keyData.id);
      store.updateGroqKey(keyData.id, { lastUsed: new Date() });

      return { success: true, content: data.choices?.[0]?.message?.content || '' };
    } catch (error) {
      console.error(`Groq key ${keyData.name} threw:`, error);
      store.markGroqKeyFailed(keyData.id);
    }
  }

  return { success: false, error: 'Every Groq key failed. Check the keys or add a new one.' };
}

/**
 * Stream a Groq completion (server-sent events, same wire format as OpenAI).
 */
export async function streamGroq(
  messages: GroqChatMessage[],
  onDelta: (chunk: string) => void,
  onDone: () => void,
  model?: string
): Promise<void> {
  const store = useSettingsStore.getState();
  const key = (store.settings.groqKeys || []).find((k) => k.isActive && k.failCount < 3);
  if (!key) throw new Error('No Groq API key available. Add one in Settings.');

  const modelToUse = model || store.settings.defaultGroqModel || GROQ_DEFAULT_MODEL;
  const response = await fetch(`${GROQ_API_BASE}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key.key}`,
    },
    body: JSON.stringify({ model: modelToUse, messages, stream: true }),
  });

  if (!response.ok || !response.body) {
    const body = await response.text().catch(() => '');
    store.markGroqKeyFailed(key.id);
    throw new Error(groqErrorText(response.status, body));
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let newlineIndex: number;
    while ((newlineIndex = buffer.indexOf('\n')) !== -1) {
      let line = buffer.slice(0, newlineIndex);
      buffer = buffer.slice(newlineIndex + 1);
      if (line.endsWith('\r')) line = line.slice(0, -1);
      if (line.trim() === '' || line.startsWith(':')) continue;
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (payload === '[DONE]') {
        onDone();
        return;
      }
      try {
        const parsed = JSON.parse(payload);
        const content = parsed.choices?.[0]?.delta?.content as string | undefined;
        if (content) onDelta(content);
      } catch {
        // A partial JSON line: keep it and wait for the rest of the chunk.
        buffer = line + '\n' + buffer;
        break;
      }
    }
  }

  store.resetGroqKeyFailCount(key.id);
  onDone();
}

/**
 * Verify a key with a one-token request before saving it.
 */
export async function testGroqKey(
  key: string,
  model: string = GROQ_DEFAULT_MODEL
): Promise<{ success: boolean; error?: string; model?: string }> {
  try {
    const response = await fetch(`${GROQ_API_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: 'Hi' }],
        max_tokens: 1,
      }),
    });

    if (!response.ok) {
      const body = await response.text();
      return { success: false, error: groqErrorText(response.status, body) };
    }

    const data: GroqCompletion = await response.json();
    if (data.error?.message) {
      return { success: false, error: data.error.message };
    }

    return { success: true, model };
  } catch (error) {
    return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
  }
}
