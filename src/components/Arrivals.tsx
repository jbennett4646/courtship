import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { ToastAction } from "@/components/ui/toast";
import { toast } from "@/components/ui/use-toast";
import { announceCourtshipNews } from "@/hooks/useCourtship";
import { announceUnread } from "@/hooks/useUnreadCounts";
import { WORDS, courtingWith, titled, type Courtship, type Gesture } from "@/lib/courtship";
import { fullName } from "@/components/ProfilePhoto";
import { supabase } from "@/lib/supabase";

// Tells a signed-in person what arrives while they're on the site: a sealed
// note, and a new count on Messages. Mounted once, in _app.
export function Arrivals() {
  const router = useRouter();
  const path = useRef("");
  path.current = router.asPath.split(/[?#]/)[0];
  const [me, setMe] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setMe(session?.user.id ?? null));
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => setMe(session?.user.id ?? null));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!me) return;
    let stopped = false;
    // The same news can arrive twice, such as after a dropped connection.
    const told = new Set<string>();

    const tell = async (key: string, from: string, href: string, link: string, say: (person: any) => { title: string; description?: string; photo?: boolean }) => {
      if (told.has(key)) return;
      told.add(key);
      const { data: person } = await supabase
        .from("profiles")
        .select("type, first_name, last_name, profile_image")
        .eq("id", from)
        .maybeSingle();
      if (stopped || !person) return;
      const { title, description, photo } = say(person);
      toast({
        seal: "heart",
        person: photo ? person : undefined,
        title,
        description,
        duration: 8000,
        action: (
          <ToastAction altText={`${link}: open ${href}`} asChild>
            <Link href={href}>{link}</Link>
          </ToastAction>
        ),
      });
    };

    const onMessage = ({ new: m }: { new: any }) => {
      announceUnread();
      // No note for what's already on screen: this conversation, or the inbox.
      if (path.current === "/messages" || path.current === `/messages/${m.sender_id}`) return;
      const words = String(m.content ?? "").replace(/\s+/g, " ").trim();
      tell(m.id, m.sender_id, `/messages/${m.sender_id}`, "Reply", (person) => ({
        title: fullName(person),
        description: `“${words.length > 110 ? `${words.slice(0, 107).trim()}...` : words}”`,
        photo: true,
      }));
    };

    const onGesture = ({ new: g }: { new: Gesture & { unseen_by: string | null } }) => {
      announceCourtshipNews();
      if (path.current === "/courtship") return;
      const key = `${g.id}-${g.status}-${g.created_at}`;
      if (g.recipient_id === me && g.status === "waiting") {
        tell(key, g.sender_id, "/courtship", "Read it", (person) => ({
          title: WORDS[g.kind].received(titled(person)),
          description: g.reasons?.length ? `Drawn to: ${g.reasons.join(", ")}` : undefined,
        }));
      } else if (g.sender_id === me && g.status === "accepted" && g.unseen_by === me) {
        tell(key, g.recipient_id, `/messages/${g.recipient_id}`, "Write to them", (person) => ({ title: WORDS[g.kind].accepted(titled(person)) }));
      }
    };

    const onCourtship = ({ new: c }: { new: Courtship & { unseen_by: string | null } }) => {
      announceCourtshipNews();
      if (path.current === "/courtship") return;
      const other = c.proposer_id === me ? c.partner_id : c.proposer_id;
      const key = `${c.id}-${c.status}`;
      if (c.status === "proposed" && c.partner_id === me) {
        tell(key, other, "/courtship", "Read it", (person) => ({ title: `${titled(person)} asks to declare a courtship` }));
      } else if (c.unseen_by === me && c.status === "active") {
        tell(key, other, `/messages/${other}`, "Write to them", (person) => ({ title: `You are in a courtship with ${courtingWith(person)}` }));
      } else if (c.unseen_by === me && c.status === "ended") {
        tell(key, other, "/courtship", "See more", (person) => ({ title: `Your courtship with ${courtingWith(person)} has ended` }));
      }
    };

    const channel = supabase
      .channel(`arrivals-${me}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "messages", filter: `recipient_id=eq.${me}` }, onMessage)
      // The database only passes on rows this person is part of.
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "gestures" }, onGesture as any)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "gestures" }, onGesture as any)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "courtships" }, onCourtship as any)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "courtships" }, onCourtship as any)
      .subscribe();

    return () => {
      stopped = true;
      supabase.removeChannel(channel);
    };
  }, [me]);

  return null;
}
