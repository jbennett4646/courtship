import { useState } from "react";
import type { CourtshipState } from "@/hooks/useCourtship";
import { WORDS, courtingWith, titled } from "@/lib/courtship";
import { cn } from "@/lib/utils";
import { ConfirmDialog } from "./ConfirmDialog";

const small = "min-h-[44px] shrink-0 rounded-lg px-3.5 text-[15px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-60";
const yes = cn(small, "bg-rose-700 text-white hover:bg-rose-800");
const no = cn(small, "border border-stone-400 bg-white hover:bg-stone-50");

// Above a conversation: where these two people stand, and the next step.
export function CourtshipBar({ person, bothWrote, courtship }: { person: any; bothWrote: boolean; courtship: CourtshipState }) {
  const [asking, setAsking] = useState(false);
  const { data, busy, actions, partnerId } = courtship;
  if (!data || !person || data.closed.has(person.id) || (data.myType === "knight") === (person.type === "knight")) return null;

  const id = person.id;
  const who = titled(person);
  const between = data.courtships.filter((c) => c.proposer_id === id || c.partner_id === id);
  const proposal = between.find((c) => c.status === "proposed");
  const theirs = data.gestures.find((g) => g.sender_id === id && g.status === "waiting");
  const matched = data.gestures.some((g) => (g.sender_id === id || g.recipient_id === id) && g.status === "accepted");
  const askedSomeone = data.courtships.some((c) => c.status === "proposed" && c.proposer_id === data.me);

  let text = "";
  let buttons: React.ReactNode = null;
  if (partnerId === id) {
    text = `You are in a courtship with ${courtingWith(person)}`;
  } else if (partnerId || data.courting.has(id)) {
    return null;
  } else if (proposal?.proposer_id === id) {
    text = `${who} asks to declare a courtship`;
    buttons = (
      <>
        <button type="button" disabled={busy} onClick={() => actions.answerCourtship(id, true)} className={yes}>Accept</button>
        <button type="button" disabled={busy} onClick={() => actions.answerCourtship(id, false)} className={no}>Not yet</button>
      </>
    );
  } else if (proposal) {
    text = `You asked ${who} to declare a courtship`;
    buttons = <button type="button" disabled={busy} onClick={() => actions.endCourtship(id)} className={no}>Take it back</button>;
  } else if (theirs) {
    text = WORDS[theirs.kind].received(who);
    buttons = (
      <>
        <button type="button" disabled={busy} onClick={() => actions.answer(id, true)} className={yes}>{WORDS[theirs.kind].accept}</button>
        <button type="button" disabled={busy} onClick={() => actions.answer(id, false)} className={no}>Kindly decline</button>
      </>
    );
  } else if ((matched || bothWrote) && !askedSomeone) {
    buttons = <button type="button" onClick={() => setAsking(true)} className={no}>Declare a courtship</button>;
  } else {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-rose-50 px-4 py-2.5 lg:px-6">
      {text && <p className="mr-auto py-1 font-semibold">{text}</p>}
      {buttons && <div className="flex flex-wrap gap-2">{buttons}</div>}
      <ConfirmDialog
        open={asking}
        title="Declare a courtship?"
        text={`We'll ask ${who}. If you both agree, your profiles will say you're in a courtship, though not with whom, and neither of you will receive new pledges or favors. Either of you can end it in Settings.`}
        yes={`Ask ${who}`}
        no="Not yet"
        busy={busy}
        onClose={() => setAsking(false)}
        onYes={async () => {
          await actions.declare(id);
          setAsking(false);
        }}
      />
    </div>
  );
}
