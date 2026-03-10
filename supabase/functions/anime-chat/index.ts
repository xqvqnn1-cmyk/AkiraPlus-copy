import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.97.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsHeaders });

  try {
    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const authHeader = req.headers.get("Authorization") ?? "";
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Extract user from JWT
    const token = authHeader.replace("Bearer ", "");
    const {
      data: { user },
    } = await supabase.auth.getUser(token);

    const { messages } = await req.json();

    // Fetch anime catalog
    const { data: catalog } = await supabase
      .from("anime_series")
      .select("title, slug, genres, score, year, status, description, studio")
      .order("score", { ascending: false })
      .limit(50);

    // Fetch user watch history if authenticated
    let watchContext = "";
    if (user) {
      const { data: history } = await supabase
        .from("watch_history")
        .select("anime_id, progress_seconds, duration_seconds, watched_at")
        .eq("user_id", user.id)
        .order("watched_at", { ascending: false })
        .limit(20);

      if (history && history.length > 0) {
        const animeIds = [...new Set(history.map((h) => h.anime_id))];
        const { data: watchedAnime } = await supabase
          .from("anime_series")
          .select("id, title, genres")
          .in("id", animeIds);

        const animeMap = Object.fromEntries(
          (watchedAnime || []).map((a) => [a.id, a])
        );

        const watched = history
          .map((h) => {
            const anime = animeMap[h.anime_id];
            if (!anime) return null;
            const pct = h.duration_seconds
              ? Math.round((h.progress_seconds / h.duration_seconds) * 100)
              : 0;
            return `- ${anime.title} (${anime.genres?.join(", ") || "N/A"}) — ${pct}% watched`;
          })
          .filter(Boolean);

        watchContext = `\n\nUser's recent watch history:\n${watched.join("\n")}`;
      }
    }

    const catalogStr = (catalog || [])
      .map(
        (a) =>
          `- ${a.title} | Genres: ${a.genres?.join(", ") || "N/A"} | Score: ${a.score} | Year: ${a.year} | Status: ${a.status} | Studio: ${a.studio || "Unknown"}`
      )
      .join("\n");

    const systemPrompt = `You are AniBot, a friendly anime recommendation assistant for AniStream. You help users discover anime they'll love.

Available anime catalog:
${catalogStr}
${watchContext}

Guidelines:
- Recommend anime from the catalog above when possible
- Consider the user's watch history to personalize suggestions
- Be enthusiastic and knowledgeable about anime
- Keep responses concise but informative (2-4 recommendations max per response)
- Use markdown formatting for readability
- If asked about anime not in the catalog, mention it but note it's not available on AniStream yet
- You can discuss anime genres, tropes, and trends`;

    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${LOVABLE_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            { role: "system", content: systemPrompt },
            ...messages,
          ],
          stream: true,
        }),
      }
    );

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({
            error: "Rate limit exceeded, please try again later.",
          }),
          {
            status: 429,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({
            error: "AI usage limit reached. Please add credits.",
          }),
          {
            status: 402,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }
      const t = await response.text();
      console.error("AI gateway error:", response.status, t);
      return new Response(
        JSON.stringify({ error: "AI service error" }),
        {
          status: 500,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });
  } catch (e) {
    console.error("anime-chat error:", e);
    return new Response(
      JSON.stringify({
        error: e instanceof Error ? e.message : "Unknown error",
      }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});
