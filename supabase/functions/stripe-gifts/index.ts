import { createClient } from "jsr:@supabase/supabase-js@2";
import { changeFrom, fromStripe } from "./signature.ts";

// Stripe calls this when someone gives, or when a gift is refunded, so the
// owner's desk can show the totals. Only the amount and date are kept.
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const secret = Deno.env.get("STRIPE_GIFTS_SECRET");
  if (!secret) return new Response("Not set up yet", { status: 503 });
  const body = await req.text();
  if (!(await fromStripe(body, req.headers.get("Stripe-Signature"), secret))) return new Response("Not from Stripe", { status: 400 });

  const change = changeFrom(JSON.parse(body));
  if (change) {
    const { error } =
      change.kind === "gift"
        ? await admin.from("gifts").upsert({ payment: change.payment, cents: change.cents, given_at: change.at }, { onConflict: "payment", ignoreDuplicates: true })
        : await admin.from("gifts").update({ refunded: change.refunded }).eq("payment", change.payment);
    if (error) {
      console.error("Gift not recorded:", error);
      return new Response("Try again", { status: 500 }); // Stripe sends it again later
    }
  }
  return new Response("ok");
});
