import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { REASONS, WORDS, titled, type GestureKind } from "@/lib/courtship";
import { cn } from "@/lib/utils";
import { Emblem, primary } from "./parts";

// Where a pledge, favor or request for a blessing is written.
export function GestureDialog({ kind, person, open, busy, onClose, onSend }: {
  kind: GestureKind;
  person: any;
  open: boolean;
  busy: boolean;
  onClose: () => void;
  onSend: (reasons: string[], note: string) => void;
}) {
  const [reasons, setReasons] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const words = WORDS[kind];
  const blessing = kind === "blessing";
  const ready = note.trim() !== "" || (!blessing && reasons.length > 0);
  const toggle = (r: string) => setReasons((all) => (all.includes(r) ? all.filter((x) => x !== r) : [...all, r]));

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !busy && onClose()}>
      <DialogContent className="max-h-[92dvh] w-[calc(100%-2rem)] max-w-[480px] overflow-y-auto rounded-2xl p-6 text-stone-900">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (ready && !busy) onSend(reasons, note.trim());
          }}
        >
          <Emblem kind={kind} className="mb-3 h-14 w-14" />
          <DialogTitle className="text-2xl font-bold tracking-tight">{words.send}</DialogTitle>
          <DialogDescription className="mt-2 text-base text-stone-700">{words.about(titled(person))}</DialogDescription>

          {!blessing && (
            <fieldset className="mt-5">
              <legend className="font-semibold">What drew you to {person.first_name}?</legend>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={reasons.includes(r)}
                    onClick={() => toggle(r)}
                    className={cn(
                      "min-h-[44px] rounded-xl border px-3.5 font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500",
                      reasons.includes(r) ? "border-rose-700 bg-rose-700 text-white" : "border-stone-400 bg-white hover:bg-stone-50"
                    )}
                  >
                    {r}
                  </button>
                ))}
              </div>
            </fieldset>
          )}

          <label className="mt-5 block font-semibold">
            {blessing ? "Your introduction" : "A few words (optional)"}
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              rows={blessing ? 5 : 3}
              placeholder={blessing ? "Who you are, your faith, and what you hope for" : ""}
              className="mt-2 w-full rounded-lg border border-stone-400 px-3.5 py-3 text-base font-normal focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700"
            />
          </label>

          <button type="submit" disabled={!ready || busy} className={cn(primary, "mt-5 w-full")}>
            {busy ? "Sending..." : words.send}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
