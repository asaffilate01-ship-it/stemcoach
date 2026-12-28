import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import { workingRequest } from "../_shared/workingHint.ts";

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin") ?? "";
  const allowed = [
    Deno.env.get("APP_ORIGIN") || "https://stemcoach.app",
    "capacitor://localhost",
    "https://localhost",
  ];
  if (!allowed.includes(origin)) return new Response(null, { status: 403 });
  const headers = {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers":
      "authorization, apikey, content-type, x-client-info, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Cache-Control": "no-store",
    Vary: "Origin",
  };
  const fail = (status: number) =>
    Response.json({ error: "Photo hints unavailable" }, { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { headers });
  const key = Deno.env.get("LOVABLE_API_KEY");
  if (
    req.method !== "POST" ||
    Deno.env.get("WORKING_HINTS_ENABLED") !== "true" ||
    !key
  )
    return fail(403);
  try {
    const auth = req.headers.get("Authorization") ?? "";
    if (!auth.startsWith("Bearer ")) return fail(401);
    const db = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );
    const { data, error } = await db.auth.getUser(auth.slice(7));
    if (error || !data.user) return fail(401);
    const actor = data.user.id;
    // Access is provisioned by staff only, separately from per-image consent.
    if (data.user.app_metadata?.working_hints !== true) return fail(403);
    const role = await db.rpc("has_role", {
      _user_id: actor,
      _role: "student",
    });
    if (role.error || role.data !== true) return fail(403);
    const stream = req.body?.getReader();
    if (!stream) return fail(400);
    const decoder = new TextDecoder();
    let bytes = 0,
      raw = "";
    for (;;) {
      const chunk = await stream.read();
      if (chunk.done) break;
      bytes += chunk.value.length;
      if (bytes > 1820000) {
        await stream.cancel();
        return fail(413);
      }
      raw += decoder.decode(chunk.value, { stream: true });
    }
    const request = workingRequest(JSON.parse(raw + decoder.decode()), actor);
    if (!request) return fail(400);
    const rate = await db.rpc("consume_coach_rate_limit", {
      _user_id: actor,
      _max_requests: 5,
      _window_seconds: 60,
    });
    if (rate.error || rate.data !== true) return fail(429);
    const response = await fetch(
      "https://ai.gateway.lovable.dev/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + key,
        },
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(25000),
      },
    );
    if (!response.ok) return fail(502);
    const hint = (await response.json()).choices?.[0]?.message?.content;
    if (typeof hint !== "string" || !hint.trim()) return fail(502);
    return Response.json({ hint: hint.trim().slice(0, 1100) }, { headers });
  } catch {
    return fail(503);
  }
});
