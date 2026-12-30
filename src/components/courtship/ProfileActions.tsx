import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { Bookmark } from "lucide-react";
import type { CourtshipState } from "@/hooks/useCourtship";
import { MOST_WAITING, WORDS, courtingWith, kindFor, nounFor, titled } from "@/lib/courtship";
import { cn } from "@/lib/utils";
import { ReportDialog } from "@/components/ReportDialog";
import { GestureDialog } from "./GestureDialog";
import { Emblem, Why, primary, quiet } from "./parts";

// The buttons on someone's full profile: show interest, write, or keep it.
export function ProfileActions({ person, courtship }: { person: any; courtship: CourtshipState }) {
  const router = useRouter();
  const [writing, setWriting] = useState(false);
  const [reporting, setReporting] = useState(false);
  const { data, busy, actions, partnerId, mayWrite } = courtship;
  const who = titled(person);

  // They're courting someone else, so leave them be.
  const taken = !!data?.courting.has(person.id) && partnerId !== person.id;
  const write = mayWrite(person.id) && (
    <Link href={`/messages/${person.id}`} className={cn(primary, "flex-1 sm:flex-none")}>
      Write to {person.type === "patriarch" ? who : person.first_name}
    </Link>
  );
  if (!data) return null;

  const kind = data.founder ? null : kindFor(data.myType, person.type);
  const mine = data.gestures.find((g) => g.sender_id === data.me && g.recipient_id === person.id);
  const theirs = data.gestures.find((g) => g.sender_id === person.id && g.recipient_id === data.me);
  const waiting = data.gestures.filter((g) => g.sender_id === data.me && g.status === "waiting").length;
  const matched = mine?.status === "accepted" || theirs?.status === "accepted";
  const kept = data.kept.includes(person.id);

  const answer = async (accept: boolean) => {
    if ((await actions.answer(person.id, accept)) && accept) router.push(`/messages/${person.id}`);
  };

  const status = () => {
    if (partnerId === person.id) return <p className="font-semibold">You are in a courtship with {courtingWith(person)}.</p>;
    if (taken) return <p className="text-stone-700">{person.type === "patriarch" ? `${who}'s daughter` : who} is in a courtship and isn&apos;t looking for anyone new.</p>;
    if (data.closed.has(person.id)) return <p className="text-stone-700">Your conversation with {who} is closed.</p>;
    if (data.resting.has(person.id)) return <p className="text-stone-700">You are in a courtship, so you and {who} can&apos;t write to each other for now.</p>;
    if (theirs?.status === "waiting")
      return (
        <div className="rounded-2xl bg-rose-50 p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <Emblem kind={theirs.kind} className="h-12 w-12" />
            <p className="text-lg font-bold leading-snug">{WORDS[theirs.kind].received(who)}</p>
          </div>
          <Why gesture={theirs} className="mt-3" />
          <div className="mt-4 flex flex-wrap gap-2.5">
            <button type="button" disabled={busy} onClick={() => answer(true)} className={cn(primary, "flex-1 sm:flex-none")}>{WORDS[theirs.kind].accept}</button>
            <button type="button" disabled={busy} onClick={() => answer(false)} className={cn(quiet, "flex-1 sm:flex-none")}>Kindly decline</button>
          </div>
        </div>
      );
    if (matched) return <p className="font-semibold">{mine?.status === "accepted" ? WORDS[mine.kind].accepted(who) : `You accepted ${who}'s ${theirs ? nounFor(theirs.kind) : ""}`}.</p>;
    if (mine?.status === "waiting")
      return (
        <div className="flex flex-wrap items-center gap-x-3">
          <p className="font-semibold">{WORDS[mine.kind].sent(who)}.</p>
          <button type="button" disabled={busy} onClick={() => actions.takeBack(person.id)} className="min-h-[44px] font-semibold text-rose-700 underline underline-offset-4">Take it back</button>
        </div>
      );
    if (mine?.status === "declined") return <p className="text-stone-700">{who} has kindly declined.</p>;
    if (!kind) return null;
    if (partnerId) return <p className="text-stone-700">You are in a courtship, so you can&apos;t send a new {nounFor(kind)}.</p>;
    if (!data.complete)
      return (
        <p className="text-stone-700">
          <Link href="/settings" className="font-semibold text-rose-700 underline underline-offset-4">Finish your profile</Link> to send {who} your {nounFor(kind)}.
        </p>
      );
    if (waiting >= MOST_WAITING)
      return (
        <p className="text-stone-700">
          You have {MOST_WAITING} waiting for an answer.{" "}
          <Link href="/courtship" className="font-semibold text-rose-700 underline underline-offset-4">Take one back</Link> to send another.
        </p>
      );
    return (
      <button type="button" onClick={() => setWriting(true)} className={cn(primary, "min-h-[52px] w-full text-lg sm:w-auto")}>
        {WORDS[kind].send}
      </button>
    );
  };

  return (
    <div className="mt-6 space-y-3">
      {status()}
      <div className="flex flex-wrap gap-2.5">
        {write}
        <button type="button" aria-pressed={kept} disabled={busy} onClick={() => actions.keep(data.me, person.id, !kept)} className={quiet}>
          <Bookmark aria-hidden="true" className={cn("h-5 w-5", kept && "fill-rose-700 text-rose-700")} />
          {kept ? "Kept" : "Keep"}
        </button>
        {person.id !== data.me && (
          <button type="button" onClick={() => setReporting(true)} className="min-h-[46px] rounded-xl px-3 font-semibold text-stone-600 underline underline-offset-4 hover:text-stone-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-300">
            Report
          </button>
        )}
      </div>
      <ReportDialog person={person} open={reporting} onClose={() => setReporting(false)} />
      {kind && (
        <GestureDialog
          kind={kind}
          person={person}
          open={writing}
          busy={busy}
          onClose={() => setWriting(false)}
          onSend={async (reasons, note) => {
            if (await actions.send(person.id, reasons, note)) setWriting(false);
          }}
        />
      )}
    </div>
  );
}
