import { useCallback, useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { ChevronLeft } from "lucide-react";
import Header from "@/components/Header";
import { PanePreview } from "@/components/LedgerWindow";
import { Fonts } from "@/components/join/shared";
import { primary, quiet } from "@/components/courtship/parts";
import { toast } from "@/components/ui/use-toast";
import { coupleName, type Couple } from "@/lib/couples";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Entry = Couple & {
  id: string;
  user_id: string | null;
  wants_help: boolean;
  help_note: string;
  status: "waiting" | "shown" | "declined";
  created_at: string;
  email: string | null;
  member: string | null;
  courted: string[] | null; // who they had a courtship with here
};

const CARD = "rounded-2xl bg-white p-5 shadow-md shadow-stone-900/10 sm:p-6";
const STATUS = { waiting: "Waiting for you", shown: "In the Ledger", declined: "Not in the Ledger" };
const sent = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
const married = (d: string) => new Date(`${d}T12:00`).toLocaleDateString("en-US", { month: "long", year: "numeric" });

// The owner's page. The database refuses everyone else.
export default function LedgerRequests() {
  const router = useRouter();
  const id = typeof router.query.request === "string" ? router.query.request : null;
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [problem, setProblem] = useState<"private" | "failed" | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return setProblem("private");
    const { data, error } = await supabase.rpc("admin_ledger");
    if (error) {
      console.error("Error loading Ledger requests:", error);
      return setProblem(error.code === "42501" ? "private" : "failed");
    }
    setProblem(null);
    setEntries(data as Entry[]);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const decide = async (e: Entry, decision: "shown" | "declined", done: string) => {
    setBusy(true);
    const { error } = await supabase.rpc("decide_ledger", { entry: e.id, decision });
    if (error) {
      console.error("Decision not saved:", error);
      toast({ variant: "destructive", title: "That didn't go through", description: error.code === "P0001" ? error.message : "Check your connection and try again." });
    } else {
      toast({ title: done });
      await load();
    }
    setBusy(false);
  };

  const row = (e: Entry) => (
    <li key={e.id}>
      <Link href={`/ledger-requests?request=${e.id}`} className={cn(CARD, "block !p-4 hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-500")}>
        <span className="block break-words text-lg font-bold leading-snug">{coupleName(e)}</span>
        <span className="block text-stone-600">Sent {sent(e.created_at)}{e.status !== "waiting" && ` • ${STATUS[e.status]}`}</span>
      </Link>
    </li>
  );

  const entry = entries?.find((e) => e.id === id);
  const waiting = entries?.filter((e) => e.status === "waiting") ?? [];
  const rest = entries?.filter((e) => e.status !== "waiting") ?? [];

  return (
    <>
      <Head>
        <title>Ledger requests | Courtingly</title>
        <meta name="robots" content="noindex" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Fonts families="family=Grenze+Gotisch:wght@500" />
      <div className="flex min-h-screen flex-col bg-stone-100 text-stone-900">
        <div className="bg-white"><Header /></div>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-14 pt-6 sm:px-6 sm:pt-9">
          {problem === "private" ? (
            <div className="py-16 text-center">
              <p>This page is only for the owner of Courtingly. If that&apos;s you, sign in with your owner account.</p>
              <Link href="/auth" className={cn(primary, "mt-5")}>Sign in</Link>
            </div>
          ) : problem === "failed" ? (
            <p className="py-16 text-center">The requests couldn&apos;t load. Check your connection and refresh.</p>
          ) : !entries ? (
            <p className="py-16 text-center text-stone-600">Loading...</p>
          ) : id ? (
            <>
              <Link href="/ledger-requests" className="-ml-1.5 inline-flex min-h-[44px] items-center gap-1 font-semibold text-rose-700">
                <ChevronLeft className="h-5 w-5" aria-hidden="true" /> All requests
              </Link>
              {!entry ? <p className="py-12 text-center">That request can&apos;t be found.</p> : (
                <div className="space-y-4">
                  <div>
                    <h1 className="text-balance break-words text-3xl font-bold tracking-tight">{coupleName(entry)}</h1>
                    <p className="mt-1.5 text-stone-600">{STATUS[entry.status]} • Sent {sent(entry.created_at)}</p>
                  </div>
                  <section className={CARD}>
                    <h2 className="text-lg font-bold">What everyone will see</h2>
                    <div className="mt-4 max-w-[280px]"><PanePreview couple={entry} /></div>
                    <p className="mt-4 font-semibold">Married {married(entry.married)}</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {entry.photo && <img src={entry.photo} alt="Their wedding photo" className="mt-3 max-h-[460px] rounded-xl" />}
                    <p className="mt-3 whitespace-pre-line break-words">{entry.story}</p>
                  </section>
                  <section className={CARD}>
                    <h2 className="text-lg font-bold">Only you can see this</h2>
                    <p className="mt-2">{entry.member ? `Sent by ${entry.member}` : entry.email ? "Sent by a member without a profile" : "They have closed their account"}{entry.email && <>, <a href={`mailto:${entry.email}`} className="break-all font-semibold text-rose-700 underline underline-offset-4">{entry.email}</a></>}.</p>
                    {entry.user_id && <p className="mt-1">{entry.courted?.length ? `Declared a courtship here with ${entry.courted.join(", ")}.` : "They haven't declared a courtship here, so you may want to ask how they met."}</p>}
                    {entry.wants_help && (
                      <>
                        <p className="mt-3 font-semibold">They&apos;d like to be considered for the yearly gift.</p>
                        <p className="mt-1 whitespace-pre-line break-words">{entry.help_note || "They didn't say how it would help."}</p>
                      </>
                    )}
                  </section>
                  <section className={CARD}>
                    {entry.status === "shown" ? (
                      <>
                        <p>Everyone can see this pane. If you take it down, they won&apos;t get an email.</p>
                        <button type="button" disabled={busy} onClick={() => decide(entry, "declined", "Taken down")} className={cn(quiet, "mt-3 w-full sm:w-auto")}>Take it down</button>
                      </>
                    ) : (
                      <>
                        <p>{entry.status === "waiting" ? "They'll get an email with whatever you decide. If you say no, it asks them to write to you." : "This isn't showing. You can still add it, and they'll get an email."}</p>
                        <div className="mt-3 flex flex-wrap gap-2.5">
                          <button type="button" disabled={busy} onClick={() => decide(entry, "shown", "Added to the Ledger")} className={cn(primary, "flex-1 sm:flex-none")}>Add to the Ledger</button>
                          {entry.status === "waiting" && <button type="button" disabled={busy} onClick={() => decide(entry, "declined", "Not added")} className={cn(quiet, "flex-1 sm:flex-none")}>Don&apos;t add</button>}
                        </div>
                      </>
                    )}
                  </section>
                </div>
              )}
            </>
          ) : (
            <>
              <Link href="/desk" className="-ml-1.5 inline-flex min-h-[44px] items-center gap-1 font-semibold text-rose-700">
                <ChevronLeft className="h-5 w-5" aria-hidden="true" /> Owner desk
              </Link>
              <h1 className="text-3xl font-bold tracking-tight">Ledger requests</h1>
              {waiting.length > 0 ? <ul className="mt-5 space-y-3">{waiting.map(row)}</ul> : <p className={cn(CARD, "mt-5")}>Nothing is waiting for you.</p>}
              {rest.length > 0 && (<><h2 className="mt-9 text-xl font-bold">Already decided</h2><ul className="mt-3 space-y-3">{rest.map(row)}</ul></>)}
            </>
          )}
        </main>
      </div>
    </>
  );
}
