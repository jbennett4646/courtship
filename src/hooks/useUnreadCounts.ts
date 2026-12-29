import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

export type UnreadCounts = Record<string, number>; // sender id -> unread messages

// Fired after a conversation is marked read, so the header and inbox agree.
const CHANGED = "courtingly:unread-changed";
export const announceUnread = () => window.dispatchEvent(new Event(CHANGED));

export async function markConversationRead(otherUserId: string) {
  const { error } = await supabase.rpc("mark_conversation_read", {
    other_user: otherUserId,
  });
  // Errors are expected until the unread migration has been run; the site just
  // carries on without unread markers.
  if (!error) announceUnread();
}

// Unread counts for the signed-in person. Pass false while signed out.
export function useUnreadCounts(enabled: boolean) {
  const [counts, setCounts] = useState<UnreadCounts>({});

  const refresh = useCallback(async () => {
    if (!enabled) {
      setCounts({});
      return;
    }
    const { data, error } = await supabase.rpc("get_unread_counts");
    if (error || !Array.isArray(data)) return;
    setCounts(
      Object.fromEntries(data.map((r: any) => [r.sender_id, Number(r.unread)]))
    );
  }, [enabled]);

  useEffect(() => {
    refresh();
    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    window.addEventListener(CHANGED, refresh);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.removeEventListener(CHANGED, refresh);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  return { counts, total, refresh };
}
