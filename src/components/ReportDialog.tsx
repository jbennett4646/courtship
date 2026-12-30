import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { primary } from "@/components/courtship/parts";
import { titled } from "@/lib/courtship";
import { REPORT_REASONS, type Reason } from "@/lib/reports";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const FIELD = "w-full rounded-lg border border-stone-400 bg-white px-3.5 text-base font-normal focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700";

// Reports someone, from their profile or from a conversation with them.
export function ReportDialog({ person, open, onClose, messages, closeConversation }: {
  person: any;
  open: boolean;
  onClose: () => void;
  messages?: { id: string; content: string }[]; // theirs, newest first; only from a conversation
  closeConversation?: () => Promise<boolean>; // when there's an open one
}) {
  const [reason, setReason] = useState<Reason | null>(null);
  const [message, setMessage] = useState("");
  const [note, setNote] = useState("");
  const [close, setClose] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const who = titled(person);

  useEffect(() => {
    if (!open) return;
    setReason(null);
    setMessage("");
    setNote("");
    setClose(false);
    setError(null);
    setSent(false);
  }, [open]);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!reason) return setError("Please choose what's wrong.");
    if (reason === "other" && !note.trim()) return setError("Please say what happened.");
    setBusy(true);
    setError(null);
    const { error } = await supabase.rpc("report_member", {
      who: person.id,
      why: reason,
      note: note.trim(),
      about_message: message || null,
      with_messages: !!messages,
    });
    if (error) {
      console.error("Report not sent:", error);
      setError(error.code === "P0001" ? error.message : "That didn't go through. Check your connection and try again.");
    } else {
      setSent(true);
      if (close && closeConversation) await closeConversation();
    }
    setBusy(false);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !busy && onClose()}>
      <DialogContent className="max-h-[92dvh] w-[calc(100%-2rem)] max-w-[480px] overflow-y-auto rounded-2xl p-6 text-stone-900">
        {sent ? (
          <div role="status">
            <DialogTitle className="text-2xl font-bold tracking-tight">Thank you for telling us</DialogTitle>
            <DialogDescription className="mt-2 text-base text-stone-700">
              We&apos;ll look into it. {who} won&apos;t be told who reported them.
            </DialogDescription>
            <button type="button" onClick={onClose} className={cn(primary, "mt-5 w-full")}>Done</button>
          </div>
        ) : (
          <form noValidate onSubmit={send}>
            <DialogTitle className="pr-6 text-2xl font-bold tracking-tight">Report {who}</DialogTitle>
            <DialogDescription className="mt-2 text-base text-stone-700">
              {who} won&apos;t be told who reported them.
              {messages && messages.length > 0 && " We'll see your recent messages with each other, so we can understand what happened."}
            </DialogDescription>

            <fieldset className="mt-5">
              <legend className="font-semibold">What&apos;s wrong?</legend>
              <div className="mt-1.5">
                {REPORT_REASONS.map((r) => (
                  <label key={r.key} className="flex min-h-[44px] cursor-pointer items-center gap-3">
                    <input type="radio" name="reason" value={r.key} checked={reason === r.key} onChange={() => { setReason(r.key); setError(null); }} className="h-5 w-5 shrink-0 accent-rose-700" />
                    {r.name}
                  </label>
                ))}
              </div>
            </fieldset>

            {messages && messages.length > 0 && (
              <label className="mt-3 block font-semibold">
                Is it about one message? (optional)
                <select value={message} onChange={(e) => setMessage(e.target.value)} className={cn(FIELD, "mt-2 h-12")}>
                  <option value="">The whole conversation</option>
                  {messages.map((m) => (
                    <option key={m.id} value={m.id}>{m.content.length > 60 ? `${m.content.slice(0, 57)}...` : m.content}</option>
                  ))}
                </select>
              </label>
            )}

            <label className="mt-4 block font-semibold">
              What happened?{reason !== "other" && " (optional)"}
              <textarea value={note} onChange={(e) => { setNote(e.target.value); setError(null); }} maxLength={1000} rows={3} className={cn(FIELD, "mt-2 py-3")} />
            </label>

            {closeConversation && (
              <label className="mt-2 flex min-h-[44px] cursor-pointer items-center gap-3">
                <input type="checkbox" checked={close} onChange={(e) => setClose(e.target.checked)} className="h-5 w-5 shrink-0 accent-rose-700" />
                <span>Also close this conversation for good</span>
              </label>
            )}

            {error && <p role="alert" className="mt-3 font-semibold text-rose-700">{error}</p>}
            <button type="submit" disabled={busy} className={cn(primary, "mt-4 w-full")}>{busy ? "Sending..." : "Send report"}</button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
