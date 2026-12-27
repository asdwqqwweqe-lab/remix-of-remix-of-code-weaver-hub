/**
 * Shared CORS + rate limiting for every edge function.
 *
 * Before this, each function answered with `Access-Control-Allow-Origin: *`,
 * so any website could call them with the public anon key and spend the
 * project's AI credit. Origins are now an explicit allowlist (the deployed app
 * plus Lovable preview hosts, which are needed for the editor's preview pane),
 * and each caller gets a per-hour request budget.
 */

const STATIC_ORIGINS = [
  'https://dev-tale-craft.lovable.app',
  'http://localhost:8080',
  'http://localhost:5173',
  'http://localhost:3000',
];

/** Lovable preview deployments: <name>.lovable.app, id-preview--…, etc. */
const PREVIEW_ORIGIN_PATTERNS = [
  /^https:\/\/[a-z0-9-]+\.lovable\.app$/i,
  /^https:\/\/[a-z0-9-]+\.lovableproject\.com$/i,
  /^https:\/\/[a-z0-9-]+\.lovableproject-dev\.com$/i,
  /^https:\/\/[a-z0-9-]+\.gpt-eng\.com$/i,
  /^https:\/\/[a-z0-9-]+\.lovable\.dev$/i,
  /^https:\/\/[a-z0-9-]+\.gptengineer\.app$/i,
];

function allowlist(): string[] {
  const extra = (Deno.env.get('ALLOWED_ORIGINS') ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return [...STATIC_ORIGINS, ...extra];
}

/** Echo the caller's origin when it is allowed, otherwise the primary app. */
export function allowedOrigin(req: Request): string {
  const list = allowlist();
  const origin = req.headers.get('origin') ?? '';
  if (origin && list.includes(origin)) return origin;
  if (origin && PREVIEW_ORIGIN_PATTERNS.some((re) => re.test(origin))) return origin;
  return list[0];
}

export function corsHeadersFor(req: Request): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': allowedOrigin(req),
    'Vary': 'Origin',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  };
}

interface Bucket {
  count: number;
  reset: number;
}

/** Per-isolate counters; good enough to stop runaway loops and casual abuse. */
const buckets = new Map<string, Bucket>();

function callerKey(req: Request): string {
  const auth = req.headers.get('authorization') ?? '';
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('cf-connecting-ip') ||
    'unknown';
  // Last 24 chars of the bearer token identify the caller without storing it.
  return `${auth.slice(-24)}|${ip}`;
}

/**
 * Returns a 429 response when the caller is over budget, otherwise null.
 * Defaults: 40 requests per hour per caller per function.
 */
export function rateLimit(req: Request, limit = 40, windowMs = 60 * 60 * 1000): Response | null {
  const key = callerKey(req);
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || now > bucket.reset) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return null;
  }

  bucket.count += 1;
  if (bucket.count <= limit) return null;

  return new Response(
    JSON.stringify({ error: 'تم تجاوز حد الطلبات. حاول مرة أخرى لاحقاً.' }),
    {
      status: 429,
      headers: {
        ...corsHeadersFor(req),
        'Content-Type': 'application/json',
        'Retry-After': String(Math.ceil((bucket.reset - now) / 1000)),
      },
    }
  );
}
