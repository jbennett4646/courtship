import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { ChevronRight } from "lucide-react";
import { CARD, Confirm, Desk, TABS, plain, red, type Question, type Tab } from "@/components/desk/Desk";
import { toast } from "@/components/ui/use-toast";
import { coupleName } from "@/lib/couples";
import { titled } from "@/lib/courtship";
import { deleteAccount } from "@/lib/deleteAccount";
import { PAGES_CHANGED } from "@/lib/ownerPages";
import { PAGES } from "@/lib/pageWords";
import { reasonName } from "@/lib/reports";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Person = {
  id: string; email: string; created_at: string; last_seen: string | null; confirmed: boolean; type: "knight" | "lady" | "patriarch" | null;
  first_name: string | null; last_name: string | null; complete: boolean; percent: number; state: "good" | "paused" | "banned"; owner: boolean;
};
type Today = {
  ledger: { id: string; husband: string; wife: string }[];
  reports: { id: string; reason: string; reported: any }[];
  signups: { id: string; email: string; created_at: string }[];
};
type Counts = [week: number, thisMonth: number, lastMonth: number, all: number];
type Numbers = Record<"visits" | "joined" | "left" | "messages" | "interest" | "accepted" | "courtships" | "marriages" | "ledger" | "gifts" | "given", Counts> & { showing: Record<"knight" | "lady" | "patriarch", number> };
type Settings = { hidden: boolean; founder: boolean; gift: boolean; give: boolean; joins: boolean; words: string; announce: boolean };

const day = (d: string) => new Date(d).toLocaleDateString("en-US", { month: "long", day: "numeric", year: new Date(d).getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
// "today at 8:37 AM", "yesterday at 9:10 PM", "December 3"
const seen = (d: string) => {
  const ago = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(d).setHours(0, 0, 0, 0)) / 86400000);
  return ago > 1 ? day(d) : `${ago === 1 ? "yesterday" : "today"} at ${new Date(d).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
};
const H2 = ({ children, className }: { children: React.ReactNode; className?: string }) => <h2 className={cn("mb-3 text-[23px] font-bold tracking-tight", className)}>{children}</h2>;
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
};

// The owner's desk. The database refuses everyone else.
export default function OwnerDesk() {
  const router = useRouter();
  const tab: Tab = TABS.find((t) => t.key === router.query.tab)?.key ?? "today";
  const [me, setMe] = useState<{ id: string; name: string } | null>(null);
  const [today, setToday] = useState<Today | null>(null);
  const [numbers, setNumbers] = useState<Numbers | null>(null);
  const [people, setPeople] = useState<Person[] | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [problem, setProblem] = useState<"private" | "failed" | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return setProblem("private");
    const { data, error } = await supabase.rpc("admin_desk");
    if (error) {
      console.error("Couldn't load the desk:", error);
      return setProblem(error.code === "42501" ? "private" : "failed");
    }
    setToday(data as Today);
    const [counts, everyone, mine, founder, gift, give, site] = await Promise.all([
      supabase.rpc("admin_numbers"),
      supabase.rpc("admin_people"),
      supabase.from("profiles").select("first_name, hidden").eq("id", session.user.id).maybeSingle(),
      supabase.rpc("owner_page", { page: "founder" }),
      supabase.rpc("owner_page", { page: "family-gift" }),
      supabase.rpc("owner_page", { page: "give" }),
      supabase.rpc("admin_settings"),
    ]);
    if (counts.error || everyone.error || mine.error || founder.error || gift.error || give.error || site.error) {
      console.error("Couldn't load the desk:", counts.error ?? everyone.error ?? mine.error ?? founder.error ?? gift.error ?? give.error ?? site.error);
      return setProblem("failed");
    }
    setNumbers(counts.data as Numbers);
    setPeople(everyone.data as Person[]);
    setMe({ id: session.user.id, name: mine.data?.first_name ?? "" });
    const s = site.data as any;
    setSettings({ hidden: !!mine.data?.hidden, founder: !!(founder.data as any)?.shown, gift: !!(gift.data as any)?.shown, give: !!(give.data as any)?.shown, joins: s.joins_open, words: s.announcement, announce: s.announcement_on });
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  // Runs something, says how it went, and loads the desk again.
  const act = async (run: () => PromiseLike<{ error: any }>, done: string): Promise<boolean> => {
    const { error } = await run();
    if (error) {
      console.error("Desk action failed:", error);
      toast({ variant: "destructive", title: "That didn't go through", description: error.code === "P0001" ? error.message : "Check your connection and try again." });
      return false;
    }
    toast({ title: done });
    await load();
    return true;
  };
  const answer = async (yes: boolean) => {
    if (yes && question) {
      setBusy(true);
      const ok = await question.run();
      setBusy(false);
      if (!ok) return;
    }
    setQuestion(null);
  };
  const askDelete = (id: string, who: string, spam?: boolean) =>
    setQuestion({
      title: `Delete ${who}?`,
      text: spam ? "This removes the sign-up. If it was a real person, they can sign up again." : "This removes their profile, photos and sign-in for good, and can't be undone. Messages they sent stay with the people they wrote to.",
      yes: "Delete",
      run: () => act(async () => ({ error: (await deleteAccount(id)) ? null : { message: "Not deleted" } }), "Deleted"),
    });

  const waiting = today ? today.ledger.length + today.reports.length + today.signups.length : 0;
  const top: Record<Tab, [string, string]> = {
    today: [`${greeting()}${me?.name ? `, ${me.name}` : ""}`, !today ? "One moment..." : waiting === 0 ? "Nothing needs you today" : waiting === 1 ? "1 thing needs you today" : `${waiting} things need you today`],
    words: ["The words on your site", "Change them right here"],
    people: ["Your members", "Only you can see this"],
    switches: ["Switches", "Each one saves when you tap it"],
  };

  return (
    <Desk tab={tab} title={problem ? "Owner desk" : top[tab][0]} line={problem ? "" : top[tab][1]} problem={problem}>
      {tab === "words" ? (
        <WordsTab settings={settings} />
      ) : tab === "today" && today ? (
        <TodayTab today={today} numbers={numbers} ask={setQuestion} act={act} askDelete={askDelete} />
      ) : tab === "today" || !people || !settings || !me ? (
        <p className="py-14 text-center text-stone-600">Loading...</p>
      ) : tab === "people" ? (
        <PeopleTab people={people} ask={setQuestion} act={act} askDelete={askDelete} />
      ) : (
        <SwitchesTab me={me.id} start={settings} onSaved={setSettings} />
      )}
      <Confirm question={question} busy={busy} onAnswer={answer} />
    </Desk>
  );
}

type Act = (run: () => PromiseLike<{ error: any }>, done: string) => Promise<boolean>;
type Ask = (q: Question) => void;
type AskDelete = (id: string, who: string, spam?: boolean) => void;

function TodayTab({ today, numbers, ask, act, askDelete }: { today: Today; numbers: Numbers | null; ask: Ask; act: Act; askDelete: AskDelete }) {
  const item = (key: string, title: string, text: string, buttons: React.ReactNode) => (
    <li key={key} className="border-t border-stone-200 p-4 first:border-0">
      <p className="text-[17px] font-bold leading-snug">{title}</p>
      <p className="break-words text-stone-600">{text}</p>
      <div className="mt-3 flex flex-wrap gap-2.5">{buttons}</div>
    </li>
  );
  const needs = [
    ...today.reports.map((r) =>
      item(r.id, "Report", `Someone reported ${titled(r.reported)}: ${reasonName(r.reason)}`, (
        <>
          <Link href={`/review?report=${r.id}`} className={red}>Review</Link>
          <button type="button" className={plain} onClick={() => ask({ title: "Dismiss this report?", text: "Nothing happens to them, and nobody is told. You can still read the report later.", yes: "Dismiss", run: () => act(() => supabase.rpc("decide_report", { report: r.id, decision: "dismissed", words: "" }), "Dismissed") })}>Dismiss</button>
        </>
      ))
    ),
    ...today.ledger.map((l) =>
      item(l.id, "Ledger request", `${coupleName(l)} would like to light a pane`, (
        <>
          <Link href={`/ledger-requests?request=${l.id}`} className={red}>Read it</Link>
          <button type="button" className={plain} onClick={() => ask({ title: `Add ${coupleName(l)}?`, text: "Their names, story and photo will show in the Marriage Ledger for everyone, and they'll get an email.", yes: "Add to the Ledger", run: () => act(() => supabase.rpc("decide_ledger", { entry: l.id, decision: "shown" }), "Added to the Ledger") })}>Add to the Ledger</button>
        </>
      ))
    ),
    ...today.signups.map((s) =>
      item(s.id, "Likely spam sign-up", `${s.email} joined ${day(s.created_at)} and never confirmed the email`, (
        <>
          <button type="button" className={red} onClick={() => askDelete(s.id, s.email, true)}>Delete</button>
          <button type="button" className={plain} onClick={() => act(() => supabase.rpc("keep_signup", { who: s.id }), "Kept")}>Keep</button>
        </>
      ))
    ),
  ];
  const rows: [string, Counts][] = numbers
    ? [
        ["Visits", numbers.visits],
        ["New members", numbers.joined],
        ["Deleted their account", numbers.left],
        ["Interest sent", numbers.interest],
        ["Interest accepted", numbers.accepted],
        ["Messages", numbers.messages],
        ["Courtships", numbers.courtships],
        ["Marriages", numbers.marriages],
        ["In the Ledger", numbers.ledger],
        ["Gifts", numbers.gifts],
        ["Amount given", numbers.given],
      ]
    : [];
  const showing = numbers?.showing;
  const some = (n: number, one: string, more: string) => `${n.toLocaleString("en-US")} ${n === 1 ? one : more}`;
  return (
    <div className="gap-7 lg:grid lg:grid-cols-2">
      <div>
        <H2>Needs you</H2>
        {needs.length ? <ul className={CARD}>{needs}</ul> : <p className={cn(CARD, "p-4")}><span className="block text-[17px] font-bold">All caught up</span>Nothing is waiting for you.</p>}
        <p className="mt-3 flex flex-wrap gap-x-6">
          <Link href="/review" className="inline-flex min-h-[44px] items-center font-semibold text-rose-700 underline underline-offset-4">All reports</Link>
          <Link href="/ledger-requests" className="inline-flex min-h-[44px] items-center font-semibold text-rose-700 underline underline-offset-4">All Ledger requests</Link>
        </p>
      </div>
      <div className="mt-6 lg:mt-0">
        <H2>Your numbers</H2>
        {showing ? (
          <div className={CARD}>
            <table className="w-full">
              <thead>
                <tr className="text-right text-stone-600">
                  <th className="p-0"><span className="sr-only">What</span></th>
                  {["Last 7 days", "This month", "Last month", "In all"].map((name) => (
                    <th key={name} scope="col" className="w-[50px] px-1 pb-1 pt-3.5 align-bottom text-sm font-semibold leading-tight last:pr-3 last:w-[62px] sm:last:pr-4 sm:w-20 sm:text-base sm:last:w-[92px]">{name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([name, counts]) => (
                  <tr key={name} className="border-t border-stone-200 first:border-0">
                    <th scope="row" className="py-2.5 pl-4 text-left font-medium leading-snug">{name}</th>
                    {counts.map((n, i) => (
                      <td key={i} className={cn("px-1 text-right text-base font-bold tabular-nums last:pr-3 sm:text-2xl sm:last:pr-4", i === 0 && "text-rose-800")}>{name === "Amount given" ? `$${Math.round(n / 100).toLocaleString("en-US")}` : n.toLocaleString("en-US")}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="border-t border-stone-200 px-4 py-3.5">
              <span className="font-semibold">Profiles showing now:</span> {some(showing.knight, "knight", "knights")}, {some(showing.lady, "lady", "ladies")}, {some(showing.patriarch, "patriarch", "patriarchs")}
            </p>
          </div>
        ) : (
          <p className="text-stone-600">Loading...</p>
        )}
      </div>
    </div>
  );
}

function WordsTab({ settings }: { settings: Settings | null }) {
  const off = (key: string) => settings && ((key === "founder" && !settings.founder) || (key === "family-gift" && !settings.gift) || (key === "give" && !settings.give));
  return (
    <>
      <H2>Pages you can edit</H2>
      <ul className={CARD}>
        {Object.entries(PAGES).map(([key, p]) => (
          <li key={key} className="border-t border-stone-200 first:border-0">
            <Link href={`/desk/${key}`} className="flex items-center gap-3 p-4 hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rose-700">
              <span className="min-w-0 flex-1">
                <span className="block text-[17px] font-bold leading-snug">{p.name}</span>
                <span className="block text-stone-600">{p.about}</span>
              </span>
              <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-sm font-semibold", off(key) ? "bg-stone-200 text-stone-700" : "bg-green-100 text-green-900")}>{off(key) ? "Only you" : "Public"}</span>
              <ChevronRight className="h-5 w-5 shrink-0 text-stone-500" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function PeopleTab({ people, ask, act, askDelete }: { people: Person[]; ask: Ask; act: Act; askDelete: AskDelete }) {
  const [find, setFind] = useState("");
  const [most, setMost] = useState(30);
  const nameOf = (p: Person) => (p.type ? [p.first_name, p.last_name].filter(Boolean).join(" ") : "") || p.email;
  const found = people.filter((p) => `${nameOf(p)} ${p.email}`.toLowerCase().includes(find.trim().toLowerCase()));
  return (
    <>
      <label className="block text-[17px] font-semibold">
        Find someone
        <input value={find} onChange={(e) => { setFind(e.target.value); setMost(30); }} placeholder="Name or email" className="mt-1.5 block h-[52px] w-full rounded-xl border border-stone-400 bg-white px-3.5 text-lg font-normal focus:border-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-700" />
      </label>
      <p className="mb-3 mt-4 text-stone-600">{found.length === 1 ? "1 person" : `${found.length} people`}</p>
      {found.length > 0 && (
        <ul className={CARD}>
          {found.slice(0, most).map((p) => {
            const tag = p.owner ? "You" : p.state !== "good" ? (p.state === "paused" ? "Paused" : "Banned") : !p.confirmed ? "Email not confirmed" : !p.type ? "No profile yet" : !p.complete ? "Hidden until finished" : "";
            return (
              <li key={p.id} className="border-t border-stone-200 p-4 first:border-0">
                <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                  <p className="min-w-0 break-words text-[17px] font-bold leading-snug">{nameOf(p)}</p>
                  {tag && <span className="shrink-0 rounded-full bg-rose-100 px-2.5 py-0.5 text-sm font-semibold text-rose-900">{tag}</span>}
                </div>
                {p.type && <p className="break-all text-stone-600">{p.email}</p>}
                <p className="text-stone-600">
                  {p.type && `${p.type[0].toUpperCase()}${p.type.slice(1)} • Profile ${p.percent}% complete • `}Joined {day(p.created_at)}
                </p>
                <p className="text-stone-600">{p.last_seen ? `Last seen ${seen(p.last_seen)}` : "Never signed in"}</p>
                {!p.owner && (
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {p.complete && p.state === "good" && <Link href={`/profiles?view=${p.id}`} className={plain}>See profile</Link>}
                    {p.state === "good" ? (
                      p.type && <button type="button" className={plain} onClick={() => ask({ title: `Pause ${nameOf(p)}?`, text: "Their profile is hidden and they can't write to anyone until you open their account again. They'll see a note about it on the site.", yes: "Pause", run: () => act(() => supabase.rpc("pause_member", { who: p.id }), "Paused") })}>Pause</button>
                    ) : (
                      <button type="button" className={plain} onClick={() => ask({ title: `Open ${nameOf(p)}'s account again?`, text: "Their profile shows again and they can write to people. They'll get an email.", yes: "Open again", run: () => act(() => supabase.rpc("lift_block", { who: p.id }), "Open again") })}>Open again</button>
                    )}
                    <button type="button" className={cn(plain, "text-red-700")} onClick={() => askDelete(p.id, nameOf(p), !p.confirmed && !p.type)}>Delete</button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {found.length > most && <button type="button" className={cn(plain, "mt-4")} onClick={() => setMost(most + 30)}>Show more</button>}
    </>
  );
}

function SwitchesTab({ me, start, onSaved }: { me: string; start: Settings; onSaved: (s: Settings) => void }) {
  const [s, setS] = useState(start);
  const [saving, setSaving] = useState(false);

  const save = async (next: Settings, run: () => PromiseLike<{ error: any }>, done?: string) => {
    if (saving) return;
    const before = s;
    setS(next);
    setSaving(true);
    const { error } = await run();
    setSaving(false);
    if (error) {
      console.error("Switch not saved:", error);
      setS({ ...before, words: next.words }); // keep what he typed
      return toast({ variant: "destructive", title: "That wasn't saved", description: error.code === "P0001" ? error.message : "Check your connection and try again." });
    }
    onSaved(next);
    window.dispatchEvent(new Event(PAGES_CHANGED));
    if (done) toast({ title: done });
  };
  const site = (next: Settings, done?: string) => save(next, () => supabase.rpc("save_settings", { joins_open: next.joins, announcement: next.words, announcement_on: next.announce }), done);

  const row = (name: string, text: string, on: boolean, flip: () => void) => (
    <button type="button" role="switch" aria-checked={on} onClick={flip} className="flex min-h-[72px] w-full items-center justify-between gap-4 p-4 text-left hover:bg-stone-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rose-700">
      <span>
        <span className="block text-[17px] font-bold leading-snug">{name}</span>
        <span className="block text-stone-600">{text}</span>
      </span>
      <span aria-hidden="true" className={cn("flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors", on ? "justify-end bg-rose-700" : "bg-stone-400")}>
        <span className="h-6 w-6 rounded-full bg-white shadow" />
      </span>
    </button>
  );
  return (
    <>
      <H2>Turn things on and off</H2>
      <div className={cn(CARD, "divide-y divide-stone-200")}>
        {row("Hide me", s.hidden ? "Members can't see you on Courtingly." : "Members can see you at the top of Browse.", s.hidden, () => save({ ...s, hidden: !s.hidden }, () => supabase.from("profiles").update({ hidden: !s.hidden }).eq("id", me).select("id").single()))}
        {row("Show my founder page", s.founder ? "Anyone can open it. There's a link at the bottom of the site." : "Only you can open it.", s.founder, () => save({ ...s, founder: !s.founder }, () => supabase.rpc("show_page", { page: "founder", show: !s.founder })))}
        {row("Show Help for new families", s.gift ? "Anyone can open it. The Marriage Ledger links to it." : "Only you can open it, and couples aren't asked about the gift.", s.gift, () => save({ ...s, gift: !s.gift }, () => supabase.rpc("show_page", { page: "family-gift", show: !s.gift })))}
        {row("Show the giving page", s.give ? "Anyone can open it and give. There's a button at the top of the site for visitors, and a link at the bottom." : "Only you can open it. Nobody is asked to give.", s.give, () => save({ ...s, give: !s.give }, () => supabase.rpc("show_page", { page: "give", show: !s.give })))}
        {row("Let new people join", s.joins ? "Anyone can sign up." : "Nobody new can sign up. Members can still sign in.", s.joins, () => site({ ...s, joins: !s.joins }))}
        <div>
          {row("Show an announcement", s.announce ? "It's at the top of every page." : "A line at the top of every page.", s.announce, () => site({ ...s, announce: !s.announce }))}
          <div className="px-4 pb-4">
            <label className="block font-semibold">
              What it says
              <textarea value={s.words} maxLength={200} rows={2} onChange={(e) => setS({ ...s, words: e.target.value })} className="mt-1.5 block w-full rounded-xl border border-stone-400 px-3.5 py-3 text-lg font-normal focus:border-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-700" />
            </label>
            {s.words !== start.words && <button type="button" disabled={saving} className={cn(red, "mt-3")} onClick={() => site(s, "Saved")}>Save the words</button>}
          </div>
        </div>
      </div>
    </>
  );
}
