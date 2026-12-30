import type { NextApiRequest, NextApiResponse } from "next";
import { callerId, isOwner } from "@/lib/server/accounts";

// The page behind each address, since /marriage-ledger is a rewrite.
const FILES: Record<string, string> = { home: "/", faq: "/faq", ledger: "/blessed-matches", privacy: "/privacy-policy" };

// Rebuilds a page right after the owner saves its words.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const me = await callerId(req);
    if (!me || !(await isOwner(me))) return res.status(403).json({ error: "Not allowed" });
    const file = Object.prototype.hasOwnProperty.call(FILES, req.body?.page) ? FILES[req.body.page] : null;
    if (!file) return res.status(400).json({ error: "No such page" });
    await res.revalidate(file);
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Refresh error:", error);
    return res.status(500).json({ error: "Not refreshed yet" });
  }
}
