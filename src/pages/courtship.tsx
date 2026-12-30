import { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import Header from "@/components/Header";
import { ProfilePhoto } from "@/components/ProfilePhoto";
import { Emblem, Why, primary, quiet } from "@/components/courtship/parts";
import { markCourtshipNewsSeen, useCourtship } from "@/hooks/useCourtship";
import { MOST_WAITING, WORDS, courtingWith, dayText, nounFor, titled } from "@/lib/courtship";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const RECENT = 30 * 24 * 60 * 60 * 1000;

export default function CourtshipPage() {
  const router = useRouter();
  const { data, failed, busy, actions, active, partnerId } = useCourtship();
  const [people, setPeople] = useState<Record<string, any> | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) router.push("/auth");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loaded = !!data;
  const ids = data
    ? Array.from(new Set([...data.gestures.flatMap((g) => [g.sender_id, g.recipient_id]), ...data.courtships.flatMap((c) => [c.proposer_id, c.partner_id])])).filter((id) => id !== data.me).sort().join()
    : "";

  useEffect(() => {
    if (!loaded) return;
    if (!ids) {
      setPeople({});
      return;
    }
    let stale = false;
    supabase
      .from("profiles")
      .select("id, type, first_name, last_name, age, location, profile_image")
      .in("id", ids.split(","))
      .then(({ data: found, error }) => {
        if (stale) return;
        if (error) console.error("Error fetching profiles:", error);
        else setPeople(Object.fromEntries((found ?? []).map((p: any) => [p.id, p])));
      });
    return () => {
      stale = true;
    };
  }, [loaded, ids]);

  // On screen now, so it's no longer news.
  const showing = loaded && !!people;
  useEffect(() => {
    if (showing) markCourtshipNewsSeen();
  }, [showing]);

  const page = () => {
    if (failed && !data) return <p className="py-16 text-center">This page couldn&apos;t load. Check your connection and refresh.</p>;
    if (!data || !people) return <p className="py-16 text-center text-stone-600">Loading...</p>;

    const { me, myType } = data;
    const gestures = data.gestures.filter((g) => people[g.sender_id === me ? g.recipient_id : g.sender_id]);
    const received = gestures.filter((g) => g.recipient_id === me && g.status === "waiting");
    const waiting = gestures.filter((g) => g.sender_id === me && g.status === "waiting");
    const accepted = gestures.filter((g) => g.status === "accepted" && !data.closed.has(g.sender_id === me ? g.recipient_id : g.sender_id));
    const declined = gestures.filter((g) => g.sender_id === me && g.status === "declined");
    const proposals = data.courtships.filter((c) => c.status === "proposed" && people[c.proposer_id === me ? c.partner_id : c.proposer_id]);
    const latest = data.courtships.find((c) => c.status === "active" || c.status === "ended");
    const ended = latest?.status === "ended" && latest.ended_by !== me && Date.now() - new Date(latest.ended_at!).getTime() < RECENT ? latest : null;
    const partner = partnerId ? people[partnerId] : null;
    const former = ended ? people[ended.proposer_id === me ? ended.partner_id : ended.proposer_id] : null;
    const nothing = !received.length && !waiting.length && !accepted.length && !declined.length && !proposals.length && !partner && !former;

    const row = (person: any, title: string, more?: React.ReactNode, buttons?: React.ReactNode, key?: string) => (
      <li key={key ?? person.id} className="flex gap-4 rounded-2xl bg-white p-4 shadow-md shadow-stone-900/10 sm:p-5">
        <Link href={`/profiles?view=${person.id}`} aria-label={`See ${titled(person)}'s profile`} className="h-fit shrink-0 rounded-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-500">
          <ProfilePhoto person={person} className="h-16 w-16 rounded-xl text-xl sm:h-20 sm:w-20" />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="break-words text-lg font-bold leading-snug">{title}</p>
          <p className="text-[15px] text-stone-600">
            {person.type === "patriarch" && person.age ? `Daughter, ${person.age}` : person.age}
            {person.age && person.location ? " • " : ""}
            {person.location}
          </p>
          {more}
          {buttons && <div className="mt-3.5 flex flex-wrap gap-2.5">{buttons}</div>}
        </div>
      </li>
    );
    const section = (name: string, rows: React.ReactNode, note?: string) => (
      <section className="mt-8">
        <h2 className="text-xl font-bold">{name}</h2>
        {note && <p className="text-stone-600">{note}</p>}
        <ul className="mt-3 space-y-3">{rows}</ul>
      </section>
    );
    const write = (person: any, className = primary) => <Link href={`/messages/${person.id}`} className={className}>Write to {person.type === "patriarch" ? titled(person) : person.first_name}</Link>;
    const accept = async (id: string) => {
      if (await actions.answer(id, true)) router.push(`/messages/${id}`);
    };

    return (
      <>
        {(partner || former || proposals.length > 0) &&
          section(
            "Courtship",
            <>
              {partner && row(partner, `You are in a courtship with ${courtingWith(partner)}`, <p className="mt-1">Since {dayText(active?.began_at)}. You can end it in <Link href="/settings" className="font-semibold text-rose-700 underline underline-offset-4">Settings</Link>.</p>, write(partner), "partner")}
              {former && row(former, `Your courtship with ${courtingWith(former)} has ended`, <p className="mt-1">You show in Browse again, and you can send and receive pledges and favors.</p>, null, "former")}
              {proposals.map((c) => {
                const mine = c.proposer_id === me;
                const person = people[mine ? c.partner_id : c.proposer_id];
                return mine
                  ? row(person, `You asked ${titled(person)} to declare a courtship`, null, <button type="button" disabled={busy} onClick={() => actions.endCourtship(person.id)} className={quiet}>Take it back</button>, c.id)
                  : row(
                      person,
                      `${titled(person)} asks to declare a courtship`,
                      <p className="mt-1">If you accept, other members won&apos;t see either of you in Browse, and your other conversations will pause, except with fathers.</p>,
                      <>
                        <button type="button" disabled={busy} onClick={() => actions.answerCourtship(person.id, true)} className={primary}>Accept</button>
                        <button type="button" disabled={busy} onClick={() => actions.answerCourtship(person.id, false)} className={quiet}>Not yet</button>
                      </>,
                      c.id
                    );
              })}
            </>
          )}

        {received.length > 0 &&
          section(
            "Waiting for your answer",
            received.map((g) => {
              const person = people[g.sender_id];
              return row(
                person,
                WORDS[g.kind].received(titled(person)),
                <Why gesture={g} className="mt-2" />,
                <>
                  <button type="button" disabled={busy} onClick={() => accept(person.id)} className={primary}>{WORDS[g.kind].accept}</button>
                  <button type="button" disabled={busy} onClick={() => actions.answer(person.id, false)} className={quiet}>Kindly decline</button>
                </>,
                g.id
              );
            })
          )}

        {accepted.length > 0 &&
          section(
            "Accepted",
            accepted.map((g) => {
              const mine = g.sender_id === me;
              const person = people[mine ? g.recipient_id : g.sender_id];
              return row(person, mine ? WORDS[g.kind].accepted(titled(person)) : `You accepted ${titled(person)}'s ${nounFor(g.kind)}`, data.resting.has(person.id) && <p className="mt-1">You can&apos;t write to each other while one of you is in a courtship.</p>, !data.resting.has(person.id) && write(person, quiet), g.id);
            })
          )}

        {waiting.length > 0 &&
          section(
            "Sent",
            waiting.map((g) => {
              const person = people[g.recipient_id];
              return row(person, WORDS[g.kind].sent(titled(person)), <Why gesture={g} className="mt-2" />, <button type="button" disabled={busy} onClick={() => actions.takeBack(person.id)} className={quiet}>Take it back</button>, g.id);
            }),
            `${waiting.length} of ${MOST_WAITING} waiting for an answer`
          )}

        {declined.length > 0 && section("Kindly declined", declined.map((g) => row(people[g.recipient_id], titled(people[g.recipient_id]), null, null, g.id)))}

        {nothing && (
          <div className="mt-6 flex flex-col items-center rounded-2xl bg-white px-6 py-12 text-center shadow-md shadow-stone-900/10">
            <Emblem kind={myType === "lady" ? "favor" : "pledge"} className="h-20 w-20" />
            <p className="mt-5 max-w-[30em] text-lg">
              {myType === "patriarch"
                ? "Nothing here yet. When a knight interests you, open his profile and invite him to call. If a knight asks for your blessing, you'll find it here too."
                : myType === "lady"
                ? "Nothing here yet. When a knight interests you, open his profile and send him your favor."
                : "Nothing here yet. When a lady interests you, open her profile and pledge your interest."}
            </p>
            <Link href="/profiles" className={cn(primary, "mt-6")}>Browse</Link>
          </div>
        )}
      </>
    );
  };

  return (
    <>
      <Head>
        <title>Pledges and favors | Courtingly</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="flex min-h-screen flex-col bg-stone-100 text-stone-900">
        <div className="bg-white"><Header /></div>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-14 pt-6 sm:px-6 sm:pt-9">
          <h1 className="text-3xl font-bold tracking-tight">Pledges and favors</h1>
          {page()}
        </main>
      </div>
    </>
  );
}
