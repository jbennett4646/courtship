import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUp, ChevronLeft, MoreVertical } from "lucide-react";
import { ConfirmDialog } from "@/components/courtship/ConfirmDialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ReportDialog } from "@/components/ReportDialog";
import { CourtshipBar } from "@/components/courtship/CourtshipBar";
import { ProfilePhoto, fullName } from "@/components/ProfilePhoto";
import { useToast } from "@/components/ui/use-toast";
import { announceCourtshipNews, useCourtship } from "@/hooks/useCourtship";
import { useStanding } from "@/hooks/useStanding";
import { markConversationRead } from "@/hooks/useUnreadCounts";
import { dayLabel, timeLabel } from "@/lib/messageDates";
import { courtingWith, titled } from "@/lib/courtship";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Message = {
  id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  created_at: string;
};

export function ConversationThread({
  currentUserId,
  recipientId,
  recipient,
  onSent,
}: {
  currentUserId: string;
  recipientId: string;
  recipient: any; // null while loading
  onSent: () => void;
}) {
  const { toast } = useToast();
  const courtship = useCourtship();
  const [closing, setClosing] = useState(false);
  const [reporting, setReporting] = useState(false);
  const paused = useStanding().standing?.state === "paused";
  const closed = !!courtship.data?.closed.has(recipientId);
  const mayWrite = courtship.mayWrite(recipientId);
  const resting = !closed && !!courtship.data?.resting.has(recipientId);
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const logRef = useRef<HTMLDivElement>(null);

  const markRead = useCallback(() => {
    if (document.visibilityState === "visible") markConversationRead(recipientId);
  }, [recipientId]);

  const load = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("messages")
        .select("id, sender_id, recipient_id, content, created_at")
        .or(
          `and(sender_id.eq.${currentUserId},recipient_id.eq.${recipientId}),` +
            `and(sender_id.eq.${recipientId},recipient_id.eq.${currentUserId})`
        )
        .order("created_at", { ascending: true });
      if (error) throw error;
      setMessages(data ?? []);
      setStatus("ready");
    } catch (error) {
      console.error("Error fetching messages:", error);
      setStatus((s) => (s === "ready" ? s : "error"));
    }
  }, [currentUserId, recipientId]);

  // The parent remounts this per person, so state never leaks between threads.
  useEffect(() => {
    load().then(markRead);

    const onVisible = () => {
      if (document.visibilityState === "visible") load().then(markRead);
    };
    document.addEventListener("visibilitychange", onVisible);

    const channel = supabase
      .channel(`thread-${currentUserId}-${recipientId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `recipient_id=eq.${currentUserId}`,
        },
        (payload: any) => {
          const incoming = payload.new as Message;
          // Everyone's messages to me arrive here; keep only this person's.
          if (incoming.sender_id !== recipientId) return;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
          markRead();
        }
      )
      .subscribe();

    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [currentUserId, recipientId, load, markRead]);

  // Stay at the newest message. Scrolls the log only, never the whole page.
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [messages.length]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = draft.trim();
    if (!content || sending) return;
    setSending(true);
    try {
      const { error } = await supabase
        .from("messages")
        .insert([{ sender_id: currentUserId, recipient_id: recipientId, content }]);
      if (error) throw error;
      setDraft("");
      await load();
      onSent();
    } catch (error: any) {
      console.error("Error sending message:", error);
      // 42501: the other person closed the conversation a moment ago.
      const shut = error?.code === "42501";
      if (shut) announceCourtshipNews();
      toast({
        variant: "destructive",
        title: "Your message wasn't sent",
        description: shut ? "This conversation is no longer open." : "It's still in the box. Please try again.",
      });
    } finally {
      setSending(false);
    }
  };

  const subtitle = [recipient?.age, recipient?.location].filter(Boolean).join(" • ");
  const firstName = recipient?.first_name;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center gap-2.5 border-b py-3 pl-1 pr-4 lg:gap-3 lg:pl-6">
        <Link
          href="/messages"
          aria-label="Back to messages"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-rose-700 lg:hidden"
        >
          <ChevronLeft className="h-6 w-6" />
        </Link>
        {recipient && (
          <>
            <ProfilePhoto person={recipient} className="h-[52px] w-[52px] rounded-full text-lg" />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h2 className="truncate text-[17px] font-bold">{fullName(recipient)}</h2>
                {recipient.type === "patriarch" && (
                  <span className="shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-zinc-700">
                    Patriarch
                  </span>
                )}
              </div>
              <p className="truncate text-sm text-zinc-600">{subtitle}</p>
            </div>
            <Link
              href={`/profiles?view=${recipientId}`}
              className="flex h-11 shrink-0 items-center rounded-full border border-zinc-300 px-4 text-sm font-semibold hover:bg-muted xl:hidden"
            >
              Profile
            </Link>
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger aria-label="More choices" className="flex h-11 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500">
                <MoreVertical className="h-5 w-5" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setReporting(true)} className="min-h-[44px] cursor-pointer px-4 text-base">
                  Report {titled(recipient)}
                </DropdownMenuItem>
                {(mayWrite || resting) && (
                  <DropdownMenuItem onSelect={() => setClosing(true)} className="min-h-[44px] cursor-pointer px-4 text-base">
                    Close this conversation
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <ReportDialog
              person={recipient}
              open={reporting}
              onClose={() => setReporting(false)}
              messages={messages.filter((m) => m.sender_id === recipientId).slice(-20).reverse()}
              closeConversation={mayWrite || resting ? () => courtship.actions.close(recipientId) : undefined}
            />
            <ConfirmDialog
              open={closing}
              title="Close this conversation?"
              text={`You and ${titled(recipient)} won't be able to write to each other or show interest again.${courtship.partnerId === recipientId ? " It also ends your courtship." : ""} This can't be undone. The messages stay in both inboxes.`}
              yes="Close for good"
              no="Keep it open"
              busy={courtship.busy}
              onClose={() => setClosing(false)}
              onYes={async () => {
                await courtship.actions.close(recipientId);
                setClosing(false);
              }}
            />
          </>
        )}
      </div>

      <CourtshipBar
        person={recipient}
        courtship={courtship}
        bothWrote={messages.some((m) => m.sender_id === currentUserId) && messages.some((m) => m.sender_id === recipientId)}
      />

      <div ref={logRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-3 lg:px-6">
        {messages.map((m, i) => {
          const prev = messages[i - 1];
          const next = messages[i + 1];
          const day = dayLabel(m.created_at);
          const newDay = !prev || dayLabel(prev.created_at) !== day;
          const mine = m.sender_id === currentUserId;
          // Photo and time appear once, under the last of a run of messages.
          const endsRun =
            !next ||
            next.sender_id !== m.sender_id ||
            dayLabel(next.created_at) !== day;
          return (
            <div key={m.id}>
              {newDay && (
                <p className="pb-3.5 pt-2.5 text-center text-[13px] font-semibold text-muted-foreground">
                  {day}
                </p>
              )}
              <div
                className={cn(
                  "flex items-end gap-2",
                  mine && "justify-end",
                  endsRun ? "pb-3.5" : "pb-1"
                )}
              >
                {!mine &&
                  (endsRun ? (
                    <ProfilePhoto person={recipient} className="h-8 w-8 rounded-full text-xs" />
                  ) : (
                    <span className="w-8 shrink-0" />
                  ))}
                <div className="max-w-[76%]">
                  <p
                    className={cn(
                      "whitespace-pre-wrap break-words rounded-[18px] px-3.5 py-2.5 text-base",
                      mine ? "bg-primary text-white" : "bg-muted text-foreground",
                      endsRun && (mine ? "rounded-br-[5px]" : "rounded-bl-[5px]")
                    )}
                  >
                    {m.content}
                  </p>
                  {endsRun && (
                    <p
                      className={cn(
                        "px-1 pt-1 text-xs text-muted-foreground",
                        mine && "text-right"
                      )}
                    >
                      {timeLabel(m.created_at)}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        {messages.length === 0 && (
          <p className="py-16 text-center text-muted-foreground">
            {status === "loading"
              ? "Loading messages..."
              : status === "error"
              ? "This conversation couldn't load. Refresh the page to try again."
              : closed || resting || !courtship.data
              ? ""
              : mayWrite
              ? `Say hello${firstName ? ` to ${firstName}` : ""}.`
              : "You can write to each other once one of you accepts."}
          </p>
        )}
      </div>

      {paused ? (
        <p className="border-t px-4 py-5 text-center text-zinc-700">You can&apos;t write while your account is paused.</p>
      ) : mayWrite || courtship.failed ? (
        <form onSubmit={send} className="flex gap-2 border-t p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:px-6">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label="Your message"
            placeholder={firstName ? `Write to ${firstName}` : "Write a message"}
            autoComplete="off"
            className="h-12 min-w-0 flex-1 rounded-full border border-input bg-background px-5 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={!draft.trim() || sending}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-white disabled:bg-zinc-400"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
        </form>
      ) : (
        courtship.data && recipient && (
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 border-t px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center text-zinc-700">
            {closed ? (
              <p className="py-2">This conversation is closed.</p>
            ) : resting ? (
              <p className="py-2">
                {courtship.data.courting.has(recipientId)
                  ? `${courtingWith(recipient)} is in a courtship now, so you can't write to each other.`
                  : `You're in a courtship now, so you and ${titled(recipient)} can't write to each other. Your messages are still here.`}
              </p>
            ) : (
              <Link href={`/profiles?view=${recipientId}`} className="flex min-h-[48px] items-center rounded-xl bg-rose-700 px-6 font-semibold text-white hover:bg-rose-800">
                See {titled(recipient)}&apos;s profile
              </Link>
            )}
          </div>
        )
      )}
    </div>
  );
}
