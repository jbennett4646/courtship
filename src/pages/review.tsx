import { useCallback, useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { ChevronLeft } from "lucide-react";
import Header from "@/components/Header";
import { ProfilePhoto, fullName } from "@/components/ProfilePhoto";
import { primary, quiet } from "@/components/courtship/parts";
import { toast } from "@/components/ui/use-toast";
import { titled } from "@/lib/courtship";
import { reasonName, type Decision, type Report } from "@/lib/reports";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const CARD = "rounded-2xl bg-white p-5 shadow-md shadow-stone-900/10 sm:p-6";
const when = (d: string) => new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
const DECIDED = { dismissed: "Dismissed", warned: "Warned", paused: "Paused", banned: "Banned" };

const CHOICES: { key: Decision; name: string; text: string; go: string }[] = [
  { key: "dismissed", name: "Dismiss", text: "Nothing happens, and nobody is told.", go: "Dismiss this report" },
  { key: "warned", name: "Warn", text: "They get an email, and a warning they must read on the site.", go: "Send the warning" },
  { key: "paused", name: "Pause", text: "Their profile is hidden and they can't write to anyone until you lift it. They get an email.", go: "Pause this account" },
  { key: "banned", name: "Ban", text: "They're signed out and can't sign back in. Any courtship ends. They get an email. You can undo it.", go: "Ban this account" },
];

// The owner's page. The database refuses everyone else.
export default function ReviewPage() {
  const router = useRouter();
  const id = typeof router.query.report === "string" ? router.query.report : null;
  const [reports, setReports] = useState<Report[] | null>(null);
  const [problem, setProblem] = useState<"private" | "failed" | null>(null);

  const load = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return setProblem("private");
    const { data, error } = await supabase.rpc("admin_reports");
    if (error) {
      console.error("Error loading reports:", error);
      return setProblem(error.code === "42501" ? "private" : "failed");
    }
    setProblem(null);
    setReports(data as Report[]);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const report = id ? reports?.find((r) => r.id === id) : null;
  const open = reports?.filter((r) => r.status === "open") ?? [];
  const done = reports?.filter((r) => r.status !== "open") ?? [];

  const row = (r: Report) => (
    <li key={r.id}>
      <Link href={`/review?report=${r.id}`} className={cn(CARD, "flex items-center gap-4 !p-4 hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-500")}>
        <ProfilePhoto person={r.evidence.reported} className="h-14 w-14 shrink-0 rounded-xl text-lg" />
        <span className="min-w-0 flex-1">
          <span className="block break-words text-lg font-bold leading-snug">{fullName(r.evidence.reported)}</span>
          <span className="block text-stone-700">{reasonName(r.reason)}</span>
          <span className="block text-sm text-stone-600">{when(r.created_at)}{r.status !== "open" && ` • ${DECIDED[r.status]}`}</span>
        </span>
      </Link>
    </li>
  );

  return (
    <>
      <Head>
        <title>Reports | Courtingly</title>
        <meta name="robots" content="noindex" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="flex min-h-screen flex-col bg-stone-100 text-stone-900">
        <div className="bg-white"><Header /></div>
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-14 pt-6 sm:px-6 sm:pt-9">
          {problem === "private" ? (
            <div className="py-16 text-center">
              <p>This page is only for the owner of Courtingly. If that&apos;s you, sign in with your owner account.</p>
              <Link href="/auth" className={cn(primary, "mt-5")}>Sign in</Link>
            </div>
          ) : problem === "failed" ? (
            <p className="py-16 text-center">The reports couldn&apos;t load. Check your connection and refresh.</p>
          ) : !reports ? (
            <p className="py-16 text-center text-stone-600">Loading...</p>
          ) : id ? (
            <>
              <Link href="/review" className="-ml-1.5 inline-flex min-h-[44px] items-center gap-1 font-semibold text-rose-700">
                <ChevronLeft className="h-5 w-5" aria-hidden="true" /> All reports
              </Link>
              {report ? <Detail key={report.id} report={report} reload={load} /> : <p className="py-12 text-center">That report can&apos;t be found.</p>}
            </>
          ) : (
            <>
              <Link href="/desk" className="-ml-1.5 inline-flex min-h-[44px] items-center gap-1 font-semibold text-rose-700">
                <ChevronLeft className="h-5 w-5" aria-hidden="true" /> Owner desk
              </Link>
              <h1 className="text-3xl font-bold tracking-tight">Reports</h1>
              {open.length > 0 ? <ul className="mt-5 space-y-3">{open.map(row)}</ul> : <p className={cn(CARD, "mt-5")}>Nothing is waiting for you.</p>}
              {done.length > 0 && (
                <>
                  <h2 className="mt-9 text-xl font-bold">Already decided</h2>
                  <ul className="mt-3 space-y-3">{done.map(row)}</ul>
                </>
              )}
            </>
          )}
        </main>
      </div>
    </>
  );
}

function Detail({ report, reload }: { report: Report; reload: () => Promise<void> }) {
  const { reported, reporter, messages } = report.evidence;
  const [choice, setChoice] = useState<Decision | null>(null);
  const [words, setWords] = useState("");
  const [busy, setBusy] = useState(false);
  const who = titled(reported);
  const chosen = CHOICES.find((c) => c.key === choice);

  const run = async (change: () => PromiseLike<{ error: any }>, done: string) => {
    setBusy(true);
    const { error } = await change();
    if (error) {
      console.error("Decision not saved:", error);
      toast({ variant: "destructive", title: "That didn't go through", description: error.code === "P0001" ? error.message : "Check your connection and try again." });
    } else {
      toast({ title: done });
      await reload();
    }
    setBusy(false);
  };

  const person = (p: any, role: string, id: string | null, facts: React.ReactNode) => (
    <div className={CARD}>
      <div className="flex gap-4">
        <ProfilePhoto person={p} className="h-20 w-20 shrink-0 rounded-xl text-2xl" />
        <div className="min-w-0">
          <p className="text-stone-600">{role}</p>
          <p className="break-words text-lg font-bold leading-snug">{fullName(p)}</p>
          <p className="text-[15px] text-stone-600">{[p?.age, p?.location].filter(Boolean).join(" • ")}</p>
          {id && <Link href={`/profiles?view=${id}`} className="inline-flex min-h-[44px] items-center font-semibold text-rose-700 underline underline-offset-4">See profile</Link>}
        </div>
      </div>
      {p?.bio && <p className="mt-2 whitespace-pre-line break-words">{p.bio}</p>}
      <div className="mt-2 text-[15px] text-stone-700">{facts}</div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-balance text-3xl font-bold tracking-tight">{titled(reporter)} reported {who}</h1>
        <p className="mt-1.5 text-stone-600">{when(report.created_at)}</p>
      </div>

      <div className={CARD}>
        <p className="text-lg font-bold">{reasonName(report.reason)}</p>
        <p className="mt-1 whitespace-pre-line break-words">{report.note || <span className="text-stone-600">No details were given.</span>}</p>
      </div>

      {messages.length > 0 && (
        <section className={CARD}>
          <h2 className="text-lg font-bold">Their conversation</h2>
          <p className="text-[15px] text-stone-600">As it was when the report was sent.</p>
          <ul className="mt-4 space-y-2.5">
            {messages.map((m, i) => (
              <li key={i} className={cn("w-fit max-w-[85%]", !m.theirs && "ml-auto")}>
                {m.picked && <p className="mb-1 text-sm font-bold text-rose-700">This is the message reported</p>}
                <p className={cn("whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5", m.theirs ? "bg-rose-100" : "bg-stone-200", m.picked && "ring-[3px] ring-rose-700")}>{m.text}</p>
                <p className="px-1 pt-1 text-xs text-stone-600">{m.theirs ? who : titled(reporter)}, {when(m.at)}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {person(reported, "Reported", report.state === "good" ? report.reported_id : null, (
          <>
            {report.joined && <p>Joined {new Date(report.joined).toLocaleDateString("en-US", { month: "long", year: "numeric" })}</p>}
            <p>{report.earlier === 0 ? "Never reported before" : report.earlier === 1 ? "Reported once before" : `Reported ${report.earlier} times before`}</p>
          </>
        ))}
        {person(reporter, "Reported by", report.reporter_id, <p>{report.by_reporter > 1 ? `Has sent ${report.by_reporter} reports in all` : "This is their only report"}</p>)}
      </div>

      {report.status !== "open" && (
        <p className={cn(CARD, "font-semibold")}>
          {report.status === "dismissed" ? "You dismissed this report" : report.status === "warned" ? `You warned ${who}` : report.status === "paused" ? `You paused ${who}` : `You banned ${who}`}
          {report.decided_at && ` on ${when(report.decided_at)}`}.
        </p>
      )}

      {!report.reported_id ? (
        <p className={CARD}>{who} has deleted their account, so there&apos;s nothing more to do.{report.status === "open" && " You can dismiss this report."}</p>
      ) : report.state !== "good" && (
        <div className={CARD}>
          <p className="font-semibold">{who} is {report.state} right now.</p>
          <button type="button" disabled={busy} onClick={() => run(() => supabase.rpc("lift_block", { who: report.reported_id }), `${who} is back`)} className={cn(quiet, "mt-3")}>
            {report.state === "paused" ? "Lift the pause" : "Undo the ban"}
          </button>
        </div>
      )}

      <section className={CARD}>
        <h2 className="text-lg font-bold">{report.status === "open" ? "What would you like to do?" : "Change your decision"}</h2>
        <div className="mt-3 space-y-2.5">
          {CHOICES.filter((c) => c.key === "dismissed" || report.reported_id).map((c) => (
            <label key={c.key} className={cn("flex cursor-pointer gap-3 rounded-xl border p-4", choice === c.key ? "border-rose-700 bg-rose-50" : "border-stone-300")}>
              <input type="radio" name="decision" checked={choice === c.key} onChange={() => setChoice(c.key)} className="mt-0.5 h-5 w-5 shrink-0 accent-rose-700" />
              <span>
                <span className="block font-bold">{c.name}</span>
                <span className="block text-stone-700">{c.text}</span>
              </span>
            </label>
          ))}
        </div>
        {chosen && chosen.key !== "dismissed" && (
          <label className="mt-4 block font-semibold">
            Add a note to {who} (optional)
            <span className="block font-normal text-stone-700">They will read this. Don&apos;t say who reported them.</span>
            <textarea value={words} onChange={(e) => setWords(e.target.value)} maxLength={1000} rows={3} className="mt-2 w-full rounded-lg border border-stone-400 px-3.5 py-3 text-base font-normal focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700" />
          </label>
        )}
        {chosen && (
          <button
            type="button"
            disabled={busy}
            onClick={() => run(() => supabase.rpc("decide_report", { report: report.id, decision: chosen.key, words: chosen.key === "dismissed" ? "" : words.trim() }), `${DECIDED[chosen.key]}`).then(() => setChoice(null))}
            className={cn(primary, "mt-4 w-full sm:w-auto")}
          >
            {busy ? "One moment..." : chosen.go}
          </button>
        )}
      </section>
    </div>
  );
}
