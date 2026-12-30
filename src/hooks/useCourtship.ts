import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "@/components/ui/use-toast";
import type { Courtship, Gesture } from "@/lib/courtship";
import type { ProfileType } from "@/lib/profileRules";
import { supabase } from "@/lib/supabase";

// Fired after any change, so every part of the page agrees.
const CHANGED = "courtingly:courtship-changed";
export const announceCourtshipNews = () => window.dispatchEvent(new Event(CHANGED));

// Reload when something changes here, or when the person comes back to the tab.
function useReload(load: () => void) {
  useEffect(() => {
    load();
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    window.addEventListener(CHANGED, load);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener(CHANGED, load);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);
}

type Data = {
  me: string;
  myType: ProfileType | null;
  founder: boolean; // me: here to help, not to be matched
  complete: boolean; // my own profile, so I can show interest
  gestures: Gesture[];
  courtships: Courtship[];
  kept: string[];
  courting: Set<string>; // everyone in a courtship, me included
  closed: Set<string>; // people I have a closed conversation with
  resting: Set<string>; // and those I can't write to while one of us is in a courtship
};

export type CourtshipState = ReturnType<typeof useCourtship>;

// Everything about the signed-in person's pledges, keepsakes and courtship.
// `data` stays null until it has loaded, and if it can't be loaded.
export function useCourtship() {
  const [data, setData] = useState<Data | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    const me = session?.user.id;
    if (!me) return;
    const [mine, gestures, courtships, kept, courting, closed, resting] = await Promise.all([
      supabase.from("profiles").select("type, founder, complete").eq("id", me).maybeSingle(),
      supabase.from("gestures").select("*").order("created_at", { ascending: false }),
      supabase.from("courtships").select("*").order("created_at", { ascending: false }),
      supabase.from("keepsakes").select("profile_id").order("created_at", { ascending: false }),
      supabase.rpc("courting_ids"),
      supabase.rpc("closed_ids"),
      supabase.rpc("resting_ids"),
    ]);
    const error = [mine, gestures, courtships, kept, courting, closed, resting].find((r) => r.error)?.error;
    if (error) {
      console.error("Error fetching courtship details:", error);
      setFailed(true);
      return;
    }
    setFailed(false);
    setData({
      me,
      myType: (mine.data?.type as ProfileType) ?? null,
      founder: !!mine.data?.founder,
      complete: !!mine.data?.complete,
      gestures: gestures.data ?? [],
      courtships: courtships.data ?? [],
      kept: (kept.data ?? []).map((k: any) => k.profile_id),
      courting: new Set((courting.data as string[] | null) ?? []),
      closed: new Set((closed.data as string[] | null) ?? []),
      resting: new Set((resting.data as string[] | null) ?? []),
    });
  }, []);
  useReload(load);

  // Runs one change, then refreshes. Returns whether it worked.
  const act = useCallback(async (change: () => PromiseLike<{ error: any }>, done?: string): Promise<boolean> => {
    setBusy(true);
    try {
      const { error } = await change();
      if (error) throw error;
      if (done) toast({ title: done });
      return true;
    } catch (error: any) {
      console.error("Courtship change failed:", error);
      toast({
        variant: "destructive",
        title: "That didn't go through",
        // P0001 is one of our own rules, already written for people to read.
        description: error?.code === "P0001" ? error.message : "Check your connection and try again.",
      });
      return false;
    } finally {
      announceCourtshipNews(); // the other person may have acted first, so refresh either way
      setBusy(false);
    }
  }, []);

  const actions = useMemo(
    () => ({
      send: (to: string, reasons: string[], note: string) => act(() => supabase.rpc("send_gesture", { to_id: to, reasons, note })),
      answer: (from: string, accept: boolean) => act(() => supabase.rpc("answer_gesture", { from_id: from, accept })),
      takeBack: (to: string) => act(() => supabase.rpc("withdraw_gesture", { to_id: to })),
      declare: (other: string) => act(() => supabase.rpc("declare_courtship", { other_id: other })),
      answerCourtship: (from: string, accept: boolean) => act(() => supabase.rpc("answer_courtship", { from_id: from, accept })),
      endCourtship: (other: string) => act(() => supabase.rpc("end_courtship", { other_id: other })),
      close: (other: string) => act(() => supabase.rpc("close_conversation", { with_id: other }), "This conversation is closed."),
      keep: (me: string, id: string, keep: boolean) =>
        act(
          () =>
            keep
              ? supabase.from("keepsakes").insert([{ owner_id: me, profile_id: id }])
              : supabase.from("keepsakes").delete().eq("owner_id", me).eq("profile_id", id),
          keep ? "Kept. Only you can see your keepsakes." : "Removed from your keepsakes."
        ),
    }),
    [act]
  );

  const active = data?.courtships.find((c) => c.status === "active") ?? null;
  const partnerId = active && data ? (active.proposer_id === data.me ? active.partner_id : active.proposer_id) : null;

  // Writing opens once either person has accepted, until one of them closes it.
  // It rests while either is in a courtship with someone else.
  const mayWrite = (id: string): boolean =>
    !!data && !data.closed.has(id) && !data.resting.has(id) && data.gestures.some((g) => g.status === "accepted" && (g.sender_id === id || g.recipient_id === id));

  return { data, failed, busy, actions, active, partnerId, mayWrite };
}

// How much is waiting to be seen or answered. Pass false while signed out.
export function useCourtshipNews(enabled: boolean): number {
  const [count, setCount] = useState(0);
  const load = useCallback(async () => {
    if (!enabled) {
      setCount(0);
      return;
    }
    const { data, error } = await supabase.rpc("courtship_news");
    if (!error) setCount(Number(data) || 0);
  }, [enabled]);
  useReload(load);
  return count;
}

export async function markCourtshipNewsSeen() {
  const { error } = await supabase.rpc("mark_courtship_news_seen");
  if (!error) announceCourtshipNews();
}
