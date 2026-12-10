import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import Stripe from "npm:stripe@17.7.0";
import { createClient } from "npm:@supabase/supabase-js@2.57.2";
import { corsHeadersFor, grantForPrice, requestAppOrigin } from "../_shared/productCatalog.ts";
import { resolveBillingBinding } from "../_shared/billingIdentity.ts";

serve(async (req) => {
  const corsHeaders = corsHeadersFor(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
      { auth: { persistSession: false } }
    );

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });

    const token = authHeader.replace("Bearer ", "");
    const { data: userData, error: userError } = await supabaseClient.auth.getUser(token);
    if (userError || !userData.user?.email) return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const user = userData.user;

    const { priceId } = await req.json();
    const grant = grantForPrice(priceId);
    if (!grant) {
      return new Response(JSON.stringify({ error: "Unsupported product price" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const stripeKey = Deno.env.get("STRIPE_SECRET_KEY");
    if (!stripeKey) throw new Error("Stripe not configured");

    const stripe = new Stripe(stripeKey, { apiVersion: "2025-08-27.basil" });
    const customers = await stripe.customers.list({ email: user.email, limit: 100 });
    const binding = resolveBillingBinding(user.id, customers);
    if (binding.kind === "review") return new Response(JSON.stringify({ error: "Billing account needs verification. Contact support; existing credits remain unchanged." }), { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } });
    const customerId = binding.kind === "owned" ? binding.customerId : (await stripe.customers.create(
      { email: user.email, metadata: { stemcoach_user_id: user.id } },
      { idempotencyKey: "stemcoach-customer-v1:" + user.id },
    )).id;

    const origin = requestAppOrigin(req);

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      mode: "payment",
      success_url: `${origin}/select-subjects?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/pricing?checkout=cancelled`,
      metadata: {
        user_id: user.id,
      },
    });

    return new Response(JSON.stringify({ url: session.url }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch {
    console.error("[CREATE-CHECKOUT] Request failed");
    return new Response(JSON.stringify({ error: "Unable to start checkout" }), {
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
