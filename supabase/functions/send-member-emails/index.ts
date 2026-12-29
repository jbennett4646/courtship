import { render, type Due } from "./email.ts";

// Runs every few minutes. Takes no input and only sends what is already due,
// so calling it more often does nothing extra.
const db = async (fn: string, args: unknown = {}) => {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const res = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: key, Authorization: `Bearer ${key}` },
    body: JSON.stringify(args),
  });
  if (!res.ok) throw new Error(`${fn}: ${res.status} ${await res.text()}`);
  return res.status === 204 ? null : res.json();
};

Deno.serve(async () => {
  let due: Due[] = [];
  try {
    due = (await db("claim_emails")) ?? [];
    if (!due.length) return Response.json({ sent: 0 });
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}` },
      body: JSON.stringify(
        due.map((d) => ({
          from: "Courtingly <hello@courtingly.love>",
          reply_to: "josh@joshwbennett.com",
          to: [d.email],
          ...render(d),
        }))
      ),
    });
    if (!res.ok) throw new Error(`Resend: ${res.status} ${await res.text()}`);
    return Response.json({ sent: due.length });
  } catch (error) {
    console.error("Member emails not sent:", error);
    if (due.length) {
      await db("release_emails", { ids: due.map((d) => d.id) }).catch((e) => console.error("Could not put them back:", e));
    }
    return Response.json({ sent: 0 }, { status: 500 });
  }
});
