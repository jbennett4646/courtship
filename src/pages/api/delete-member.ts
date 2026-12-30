import type { NextApiRequest, NextApiResponse } from "next";
import { callerId, deleteAccount, isOwner } from "@/lib/server/accounts";

// The owner deletes someone else's account. Never an owner's.
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const me = await callerId(req);
    if (!me || !(await isOwner(me))) return res.status(403).json({ error: "Not allowed" });
    const id = req.body?.id;
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: "No such member" });
    if (await isOwner(id)) return res.status(403).json({ error: "Owners can't be deleted here" });
    await deleteAccount(id);
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("Delete member error:", error);
    return res.status(500).json({ error: "Not deleted" });
  }
}
