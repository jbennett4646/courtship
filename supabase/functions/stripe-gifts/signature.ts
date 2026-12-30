// Whether Stripe really sent this. Stripe signs each message with a secret that
// only it and this function know, along with the time, so an old one can't be replayed.
export async function fromStripe(body: string, header: string | null, secret: string, now = Date.now() / 1000): Promise<boolean> {
  const parts = (header ?? "").split(",").map((p) => p.trim().split("="));
  const time = parts.find(([k]) => k === "t")?.[1] ?? "";
  if (!/^\d+$/.test(time) || Math.abs(now - Number(time)) > 300) return false;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  for (const [k, sig] of parts) {
    if (k !== "v1" || !/^[0-9a-f]{64}$/.test(sig ?? "")) continue;
    const bytes = Uint8Array.from(sig.match(/../g)!, (h) => parseInt(h, 16));
    if (await crypto.subtle.verify("HMAC", key, bytes, enc.encode(`${time}.${body}`))) return true;
  }
  return false;
}

export type Change = { kind: "gift"; payment: string; cents: number; at: string } | { kind: "refund"; payment: string; refunded: number };

// What a message from Stripe means for the gifts, if anything. The same Stripe
// account takes payments for other things, so only pages marked as Courtingly's count.
export function changeFrom(event: any): Change | null {
  const o = event?.data?.object;
  if (!o || !event.livemode || typeof o.payment_intent !== "string") return null;
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    if (o.metadata?.site !== "courtingly" || o.payment_status !== "paid" || o.currency !== "usd" || !(o.amount_total > 0)) return null;
    return { kind: "gift", payment: o.payment_intent, cents: o.amount_total, at: new Date(event.created * 1000).toISOString() };
  }
  if (event.type === "charge.refunded") return { kind: "refund", payment: o.payment_intent, refunded: o.amount_refunded };
  return null;
}
