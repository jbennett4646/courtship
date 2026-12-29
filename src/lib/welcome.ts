import { WORDS, titled, type GestureKind } from "@/lib/courtship";
import { supabase } from "@/lib/supabase";

type News = { description: string; href?: string; link?: string };

const NOTHING: News = { description: "It is good to see you again." };

// The most important thing waiting for someone who just signed in. Never
// throws: if it can't be loaded, they get a plain greeting.
export async function whatsWaiting(me: string): Promise<News> {
  try {
    const [gestures, courtships, unread] = await Promise.all([
      supabase.from("gestures").select("sender_id, recipient_id, kind, status").or(`and(recipient_id.eq.${me},status.eq.waiting),unseen_by.eq.${me}`),
      supabase.from("courtships").select("proposer_id, partner_id, status, ended_by").or(`and(partner_id.eq.${me},status.eq.proposed),unseen_by.eq.${me}`),
      supabase.rpc("get_unread_counts"),
    ]);

    // Who each piece of news is about, and how to say it.
    const items: { id: string; say: (who: string) => string }[] = [
      ...(courtships.data ?? []).map((c: any) => ({
        id: c.proposer_id === me ? c.partner_id : c.proposer_id,
        say: (who: string) =>
          c.status === "proposed" ? `${who} asks to declare a courtship` : c.status === "active" ? `You are in a courtship with ${who}` : `Your courtship with ${who} has ended`,
      })),
      ...(gestures.data ?? []).map((g: any) => ({
        id: g.sender_id === me ? g.recipient_id : g.sender_id,
        say: (who: string) => (g.sender_id === me ? WORDS[g.kind as GestureKind].accepted(who) : WORDS[g.kind as GestureKind].received(who)),
      })),
    ];
    const senders: any[] = Array.isArray(unread.data) ? unread.data : [];
    const about = items.length === 1 ? items[0].id : !items.length && senders.length === 1 ? senders[0].sender_id : null;
    const who = about
      ? titled((await supabase.from("profiles").select("type, first_name, last_name").eq("id", about).maybeSingle()).data as any)
      : "";

    if (items.length === 1) return { description: `${items[0].say(who)}.`, href: "/courtship", link: "Read it" };
    if (items.length > 1) return { description: `${items.length} pledges, favors or answers are waiting for you.`, href: "/courtship", link: "See them" };
    if (senders.length === 1) return { description: `${who} has written to you.`, href: `/messages/${senders[0].sender_id}`, link: "Read it" };
    if (senders.length > 1) return { description: `${senders.length} people have written to you.`, href: "/messages", link: "Read your messages" };
  } catch (error) {
    console.error("Couldn't check what's waiting:", error);
  }
  return NOTHING;
}
