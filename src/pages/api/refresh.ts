import type { NextApiRequest, NextApiResponse } from "next";

// The page behind each address, since /marriage-ledger is a rewrite.
const FILES: Record<string, string> = { home: "/", faq: "/faq", ledger: "/blessed-matches", privacy: "/privacy-policy" };

// The database gives the desk's count only to the owner, and nothing to anyone else.
async function isOwner(authorization?: string): Promise<boolean> {
  if (!authorization) return false;
  const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/desk_count`, {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, Authorization: authorization },
    body: "{}",
  });
  return res.ok && typeof (await res.json()) === "number";
}

// Rebuilds a page right after the owner saves its words.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    if (!(await isOwner(req.headers.authorization))) return res.status(403).json({ error: "Not allowed" });
    const file = Object.prototype.hasOwnProperty.call(FILES, req.body?.page) ? FILES[req.body.page] : null;
    if (!file) return res.status(400).json({ error: "No such page" });
    await res.revalidate(file);
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Refresh error:", error);
    return res.status(500).json({ error: "Not refreshed yet" });
  }
}
