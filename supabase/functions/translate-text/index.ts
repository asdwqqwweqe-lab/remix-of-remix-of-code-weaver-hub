import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeadersFor, rateLimit } from '../_shared/http.ts';


serve(async (req) => {
  const corsHeaders = corsHeadersFor(req);
  const limited = rateLimit(req);
  if (limited) return limited;
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { text, targetLang = 'ar' } = await req.json();
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    if (!text || text.length > 500) {
      throw new Error("Invalid text length");
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash-lite",
        messages: [
          { 
            role: "system", 
            content: `You are a translator. Translate the given English text to ${targetLang === 'ar' ? 'Arabic' : targetLang}. 
                      Only respond with the translation, nothing else. 
                      Keep technical terms in English if commonly used that way.` 
          },
          { role: "user", content: text },
        ],
        max_tokens: 500,
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      throw new Error("Translation failed");
    }

    const data = await response.json();
    const translation = data.choices?.[0]?.message?.content?.trim() || text;

    return new Response(JSON.stringify({ translation }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Translation error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Translation failed" }), 
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
