import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeadersFor, rateLimit } from '../_shared/http.ts';

/**
 * Streaming chat endpoint used by `src/lib/ai-service.ts` (streamAI).
 * It was referenced by the client but never deployed, so every streaming
 * AI action returned 404 and fell back to an error toast.
 */

serve(async (req) => {
  const corsHeaders = corsHeadersFor(req);
  const limited = rateLimit(req);
  if (limited) return limited;
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const { prompt, systemPrompt, model } = await req.json() as {
      prompt?: string;
      systemPrompt?: string;
      model?: string;
    };

    if (!prompt || typeof prompt !== "string") {
      return new Response(JSON.stringify({ error: "prompt required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const apiKey = Deno.env.get("LOVABLE_API_KEY");
    if (!apiKey) {
      return new Response(JSON.stringify({ error: "AI is not configured" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const messages: Array<{ role: string; content: string }> = [];
    if (systemPrompt) messages.push({ role: "system", content: String(systemPrompt) });
    messages.push({ role: "user", content: prompt });

    const upstream = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: model || "google/gemini-2.5-flash",
        messages,
        stream: true,
      }),
    });

    if (!upstream.ok) {
      const status = upstream.status;
      const body = await upstream.text().catch(() => "");
      console.error("ai-stream upstream error", status, body);
      const msg =
        status === 429
          ? "تم تجاوز حد الطلبات، حاول لاحقاً"
          : status === 402
          ? "الرصيد نفد — يُرجى إضافة رصيد"
          : "AI request failed";
      return new Response(JSON.stringify({ error: msg }), {
        status,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (e) {
    console.error("ai-stream error", e);
    return new Response(JSON.stringify({ error: (e as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
