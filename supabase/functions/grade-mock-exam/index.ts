import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) throw new Error("Unauthorized");
    const token = authHeader.replace("Bearer ", "");

    const anonClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } },
    );
    const { data: claimsData, error: claimsError } =
      await anonClient.auth.getClaims(token);
    if (claimsError || !claimsData?.claims?.sub)
      throw new Error("Unauthorized");
    const userId = claimsData.claims.sub as string;

    const admin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false } },
    );

    const body = await req.json();
    if (
      typeof body?.session_id !== "string" ||
      !Array.isArray(body.submissions) ||
      !body.submissions.length ||
      body.submissions.length > 100
    )
      throw Error("Invalid receipt request");
    const answers = body.submissions.map(
      (row: { question_id: unknown; answer: unknown }) => {
        if (
          typeof row?.question_id !== "string" ||
          (row.answer !== null &&
            (typeof row.answer !== "string" || row.answer.length > 2000))
        )
          throw Error("Invalid answer");
        return { question_id: row.question_id, answer: row.answer };
      },
    );
    const { data, error } = await admin.rpc("finish_verified_mock", {
      _learner: userId,
      _id: body.session_id,
      _answers: answers,
    });
    if (error || !data) throw Error("Submission not confirmed");
    return Response.json(data, {
      headers: { ...corsHeaders, "Cache-Control": "no-store" },
    });
  } catch (e) {
    const unauthorized = e instanceof Error && e.message === "Unauthorized";
    return Response.json(
      { error: unauthorized ? "Unauthorized" : "Submission not confirmed" },
      {
        status: unauthorized ? 401 : 409,
        headers: { ...corsHeaders, "Cache-Control": "no-store" },
      },
    );
  }
});
