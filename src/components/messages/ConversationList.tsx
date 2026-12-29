import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { Emblem } from "@/components/courtship/parts";
import { ProfilePhoto, fullName } from "@/components/ProfilePhoto";
import { useCourtshipNews } from "@/hooks/useCourtship";
import { useUnreadCounts } from "@/hooks/useUnreadCounts";
import { inboxLabel } from "@/lib/messageDates";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Conversation = {
  person: any;
  lastMessage: string;
  lastAt: string;
  fromMe: boolean;
};

export function ConversationList({
  currentUserId,
  activeId,
  refreshKey,
}: {
  currentUserId: string;
  activeId?: string;
  refreshKey?: number; // changes when a message is sent from the open thread
}) {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [query, setQuery] = useState("");
  const { counts, refresh: refreshUnread } = useUnreadCounts(true);
  const news = useCourtshipNews(true);

  const load = useCallback(async () => {
    try {
      const { data: messages, error } = await supabase
        .from("messages")
        .select("id, content, created_at, sender_id, recipient_id")
        .or(`sender_id.eq.${currentUserId},recipient_id.eq.${currentUserId}`)
        .order("created_at", { ascending: false });
      if (error) throw error;

      // Newest first, so the first message seen for a person is their latest.
      const latest = new Map<string, any>();
      (messages ?? []).forEach((m: any) => {
        const other = m.sender_id === currentUserId ? m.recipient_id : m.sender_id;
        if (!latest.has(other)) latest.set(other, m);
      });

      let people: any[] = [];
      if (latest.size > 0) {
        const { data, error: peopleError } = await supabase
          .from("profiles")
          .select("id, type, first_name, last_name, profile_image")
          .in("id", Array.from(latest.keys()));
        if (peopleError) throw peopleError;
        people = data ?? [];
      }

      const byId = new Map(people.map((p) => [p.id, p] as const));
      setConversations(
        Array.from(latest.entries())
          .filter(([id]) => byId.has(id)) // skip people who deleted their profile
          .map(([id, m]) => ({
            person: byId.get(id),
            lastMessage: m.content,
            lastAt: m.created_at,
            fromMe: m.sender_id === currentUserId,
          }))
      );
      setStatus("ready");
    } catch (error) {
      console.error("Error fetching conversations:", error);
      setStatus((s) => (s === "ready" ? s : "error"));
    }
  }, [currentUserId]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  // Keep the list current as messages arrive or the person comes back.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);
    const channel = supabase
      .channel(`inbox-${currentUserId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${currentUserId}`,
        },
        () => {
          load();
          refreshUnread();
        }
      )
      .subscribe();
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [currentUserId, load, refreshUnread]);

  const q = query.trim().toLowerCase();
  const shown = conversations.filter((c) =>
    fullName(c.person).toLowerCase().includes(q)
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="px-4 pb-3 pt-5">
        <h1 className="mb-3 text-2xl font-bold">Messages</h1>
        <Link
          href="/courtship"
          className="mb-3 flex min-h-[56px] items-center gap-3 rounded-xl bg-rose-50 px-3 font-semibold hover:bg-rose-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          <Emblem kind="pledge" className="h-9 w-9" />
          <span className="flex-1">Pledges and favors</span>
          {news > 0 && <span className="rounded-full bg-rose-700 px-2.5 py-0.5 text-sm text-white">{news} new</span>}
          <ChevronRight aria-hidden="true" className="h-5 w-5 text-stone-600" />
        </Link>
        <label className="flex h-11 items-center gap-2 rounded-xl bg-muted px-3 focus-within:ring-2 focus-within:ring-rose-500">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search messages by name"
            placeholder="Search by name"
            className="min-w-0 flex-1 bg-transparent text-base outline-none"
          />
        </label>
      </div>

      <ul className="min-h-0 flex-1 overflow-y-auto pb-4">
        {shown.map((c) => {
          const active = c.person.id === activeId;
          const unread = !active && (counts[c.person.id] ?? 0) > 0;
          return (
            <li key={c.person.id}>
              <Link
                href={`/messages/${c.person.id}`}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3.5 px-4 py-3 hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rose-500",
                  active && "bg-rose-50 hover:bg-rose-50"
                )}
              >
                <ProfilePhoto person={c.person} className="h-[60px] w-[60px] rounded-full text-xl" />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="truncate font-semibold">{fullName(c.person)}</span>
                    {c.person.type === "patriarch" && (
                      <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-zinc-700">
                        Patriarch
                      </span>
                    )}
                    <span className="ml-auto shrink-0 text-[13px] text-muted-foreground">
                      {inboxLabel(c.lastAt)}
                    </span>
                  </span>
                  <span className="mt-0.5 flex items-center gap-2.5">
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate text-[15px]",
                        unread ? "font-semibold text-foreground" : "text-zinc-600"
                      )}
                    >
                      {c.fromMe ? "You: " : ""}
                      {c.lastMessage}
                    </span>
                    {unread && (
                      <span
                        role="img"
                        aria-label="Unread"
                        className="h-2.5 w-2.5 shrink-0 rounded-full bg-primary"
                      />
                    )}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
        {shown.length === 0 && (
          <li className="px-6 py-10 text-center text-muted-foreground">
            {status === "loading"
              ? "Loading messages..."
              : status === "error"
              ? "Your messages couldn't load. Refresh the page to try again."
              : q
              ? "No one by that name."
              : "No messages yet. Once a pledge or favor is accepted, you can write to each other here."}
          </li>
        )}
      </ul>
    </div>
  );
}
