import { render, renderNotice, type Due, type Notice } from "./email.ts";

// Runs every few minutes, and right after a report or a decision. Takes no
// input and only sends what is already due, so calling it more often does
// nothing extra.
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

// Takes what is due, sends it, and puts it back if sending fails.
async function send<T extends { id: string; email: string }>(claim: string, release: string, write: (item: T) => { subject: string; html: string; text: string }) {
  let due: T[] = [];
  try {
    due = (await db(claim)) ?? [];
    if (!due.length) return 0;
    const res = await fetch("https://api.resend.com/emails/batch", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${Deno.env.get("RESEND_API_KEY")}` },
      body: JSON.stringify(
        due.map((d) => ({ from: "Courtingly <hello@courtingly.love>", reply_to: "josh@joshwbennett.com", to: [d.email], ...write(d) }))
      ),
    });
    if (!res.ok) throw new Error(`Resend: ${res.status} ${await res.text()}`);
    return due.length;
  } catch (error) {
    console.error(`${claim}: not sent:`, error);
    if (due.length) {
      await db(release, { ids: due.map((d) => d.id) }).catch((e) => console.error("Could not put them back:", e));
    }
    return -1;
  }
}

Deno.serve(async () => {
  const notices = await send<Notice>("claim_notices", "release_notices", renderNotice);
  const members = await send<Due>("claim_emails", "release_emails", render);
  const failed = notices < 0 || members < 0;
  return Response.json({ sent: Math.max(members, 0), notices: Math.max(notices, 0) }, { status: failed ? 500 : 200 });
});
