import { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import Header from "@/components/Header";
import { PanePreview } from "@/components/LedgerWindow";
import { Fonts, PhotoFrame } from "@/components/join/shared";
import type { Picture } from "@/lib/couples";
import type { OwnerPageContent } from "@/lib/ownerPages";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const PICTURES: [Picture, string][] = [["rings", "Rings"], ["castle", "Castle"], ["heart", "Heart"], ["tree", "Tree"], ["cross", "Cross"]];
const BLANK = { husband: "", wife: "", last_name: "", month: "", year: "", picture: "rings" as Picture, story: "", photo: "", wants_help: true, help_note: "" };

const box = "mt-1.5 block w-full rounded-xl border-2 border-[#c9a96b] bg-white px-3.5 text-lg placeholder:text-stone-500 focus:border-rose-700 focus:outline-none";
const label = "block text-xl font-bold";
const button = "inline-flex min-h-[56px] items-center justify-center rounded-xl bg-rose-700 px-8 text-[21px] font-bold text-white hover:bg-rose-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-rose-300 disabled:opacity-60";

// A couple asks to join the Marriage Ledger. The owner approves each one.
export default function ShareStory() {
  const [state, setState] = useState<"loading" | "signed-out" | "failed" | "form" | "sent" | "shown">("loading");
  const [form, setForm] = useState(BLANK);
  const [before, setBefore] = useState<"waiting" | "declined" | null>(null);
  const [gift, setGift] = useState<OwnerPageContent | null>(null);
  const [agreed, setAgreed] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  const put = (change: Partial<typeof BLANK>) => {
    setProblem("");
    setForm((f) => ({ ...f, ...change }));
  };

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return setState("signed-out");
      const [mine, page] = await Promise.all([supabase.rpc("my_ledger_entry"), supabase.rpc("owner_page", { page: "family-gift" })]);
      if (mine.error) {
        console.error("Couldn't load the Ledger request:", mine.error);
        return setState("failed");
      }
      setGift(page.data as OwnerPageContent | null);
      const e = mine.data as any;
      if (e?.status === "shown") return setState("shown");
      if (e) {
        const [year, month] = e.married.split("-");
        setForm({ husband: e.husband, wife: e.wife, last_name: e.last_name, month: String(Number(month)), year, picture: e.picture, story: e.story, photo: e.photo ?? "", wants_help: e.wants_help, help_note: e.help_note });
        setBefore(e.status);
      }
      setState("form");
    })();
  }, []);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (sending) return;
    const year = Number(form.year);
    const now = new Date();
    if (!form.husband.trim() || !form.wife.trim() || !form.last_name.trim()) return setProblem("Please add his name, her name and your last name.");
    if (!form.month || !/^\d{4}$/.test(form.year) || year < 1950 || new Date(year, Number(form.month) - 1) > now) return setProblem("Please check the month and year you married.");
    if (!form.story.trim()) return setProblem("Please tell your story.");
    if (!agreed) return setProblem("Please confirm that you both agree.");
    setSending(true);
    const { error } = await supabase.rpc("send_ledger_entry", {
      husband: form.husband,
      wife: form.wife,
      last_name: form.last_name,
      married: `${form.year}-${form.month.padStart(2, "0")}-01`,
      picture: form.picture,
      story: form.story,
      photo: form.photo || null,
      wants_help: !!gift && form.wants_help, // only if they were asked
      help_note: form.help_note,
      agreed,
    });
    setSending(false);
    if (error) {
      console.error("Ledger request not sent:", error);
      return setProblem(error.code === "P0001" ? error.message : "That didn't go through. Check your connection and try again.");
    }
    setState("sent");
    window.scrollTo(0, 0);
  };

  const say = (title: string, text: React.ReactNode, link?: { href: string; name: string }) => (
    <div className="py-6 text-center">
      <h1 className="text-balance text-[44px] font-medium leading-none text-[#9f1239] [font-family:'Grenze_Gotisch',Georgia,serif] lg:text-[56px]">{title}</h1>
      <p className="mx-auto mt-4 max-w-[27em] text-xl leading-normal">{text}</p>
      {link && <Link href={link.href} className={cn(button, "mt-6")}>{link.name}</Link>}
    </div>
  );
  const contact = <span className="whitespace-nowrap">josh@joshwbennett.com</span>;

  return (
    <>
      <Head>
        <title>Light your pane | Courtingly</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Fonts families="family=Grenze+Gotisch:wght@500" />
      <div className="bg-white"><Header /></div>
      <main className="flex-1 bg-[#24101a] px-3 py-7 font-alegreya text-lg text-[#2a1016] sm:px-6 lg:py-12">
        <div className="mx-auto max-w-[760px] rounded-2xl bg-[#fbeed5] px-5 py-7 sm:px-10 sm:py-9">
          {state === "loading" && <p className="py-20 text-center">Loading...</p>}
          {state === "failed" && <p className="py-20 text-center">This page couldn&apos;t load. Check your connection and refresh.</p>}
          {state === "signed-out" && say("Light your pane", <>Sign in with the account you met on, so we know it&apos;s you. If you&apos;ve closed your account, write to {contact}.</>, { href: "/auth", name: "Sign in" })}
          {state === "shown" && say("Your pane is lit", <>Your names are in the Ledger. To change something or take it down, write to {contact}.</>, { href: "/marriage-ledger", name: "See the Ledger" })}
          {state === "sent" && say("Congratulations", "Thank you for sharing your story. We read each one before it appears, and we'll email you when yours is in the window.", { href: "/marriage-ledger", name: "Back to the Ledger" })}
          {state === "form" && (
            <form onSubmit={send} noValidate className="space-y-7">
              <div>
                <h1 className="text-[44px] font-medium leading-none text-[#9f1239] [font-family:'Grenze_Gotisch',Georgia,serif] lg:text-[56px]">Light your pane</h1>
                <p className="mt-3 text-xl leading-normal">
                  {before === "waiting"
                    ? "Your request is waiting to be read. You can still change it here."
                    : before === "declined"
                    ? <>We couldn&apos;t add this as it was. Change it and send it again, or write to {contact}.</>
                    : "Tell us about your marriage. We read each story before it appears."}
                </p>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <label className={cn(label)}>His first name<input value={form.husband} maxLength={40} onChange={(e) => put({ husband: e.target.value })} className={cn(box, "h-[52px] font-normal")} /></label>
                <label className={cn(label)}>Her first name<input value={form.wife} maxLength={40} onChange={(e) => put({ wife: e.target.value })} className={cn(box, "h-[52px] font-normal")} /></label>
                <label className={cn(label, "sm:col-span-2")}>Last name<input value={form.last_name} maxLength={40} onChange={(e) => put({ last_name: e.target.value })} className={cn(box, "h-[52px] font-normal")} /></label>
                <label className={label}>
                  Month you married
                  <select value={form.month} onChange={(e) => put({ month: e.target.value })} className={cn(box, "h-[52px] font-normal")}>
                    <option value="">Choose one</option>
                    {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
                  </select>
                </label>
                <label className={label}>Year<input value={form.year} inputMode="numeric" maxLength={4} placeholder="2027" onChange={(e) => put({ year: e.target.value.replace(/\D/g, "") })} className={cn(box, "h-[52px] font-normal")} /></label>
              </div>
              <div className="grid items-center gap-5 sm:grid-cols-[1fr_250px]">
                <div role="group" aria-label="Picture for your pane">
                  <p className={label}>Picture for your pane</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {PICTURES.map(([value, name]) => (
                      <button key={value} type="button" aria-pressed={form.picture === value} onClick={() => put({ picture: value })} className={cn("min-h-[46px] rounded-xl border-2 px-4 focus:outline-none focus-visible:ring-4 focus-visible:ring-rose-300", form.picture === value ? "border-rose-700 bg-rose-700 font-bold text-white" : "border-[#c9a96b] bg-white")}>{name}</button>
                    ))}
                  </div>
                </div>
                <div className="mx-auto w-full max-w-[250px]">
                  <PanePreview couple={{ husband: form.husband.trim() || "His name", wife: form.wife.trim() || "Her name", last_name: form.last_name.trim() || "Last name", married: "", picture: form.picture, glass: "rose", story: "" }} />
                </div>
              </div>
              <label className={label}>
                Your story
                <span className="block text-lg font-normal leading-snug">How you met, how you courted, and what you&apos;d tell someone still waiting. Everyone can read this.</span>
                <textarea value={form.story} maxLength={3000} rows={8} onChange={(e) => put({ story: e.target.value })} className={cn(box, "py-3 font-normal")} />
              </label>
              <div>
                <p className={label}>Wedding photo (optional)</p>
                <p className="mb-3 leading-snug">Shown with your story.</p>
                <div className="flex flex-wrap items-center gap-4">
                  <PhotoFrame value={form.photo} folder="ledger" onChange={(url) => put({ photo: url })} className="h-44 w-44 rounded-xl border-2 border-dashed border-[#a8854a] bg-white"><span className="font-bold">Choose a photo</span></PhotoFrame>
                  {form.photo && <button type="button" onClick={() => put({ photo: "" })} className="min-h-[44px] font-bold text-rose-800 underline underline-offset-4">Remove photo</button>}
                </div>
              </div>
              {gift && (
                <div className="rounded-xl border-2 border-[#c9a96b] p-4 sm:p-5">
                  {!gift.shown && <p className="mb-2 font-bold text-rose-800">Draft. Only you can see this part until the gift page is on.</p>}
                  <label className="flex cursor-pointer gap-3">
                    <input type="checkbox" checked={form.wants_help} onChange={(e) => put({ wants_help: e.target.checked })} className="mt-1 h-6 w-6 shrink-0 accent-rose-700" />
                    <span><span className="block text-xl font-bold">Consider us for the yearly gift</span><span className="block leading-snug">It helps new couples start a family. <Link href="/family-gift" target="_blank" className="font-bold text-rose-800 underline underline-offset-4">How it works</Link></span></span>
                  </label>
                  {form.wants_help && (
                    <label className="mt-4 block text-xl font-bold">
                      How would a gift help you start your family? (optional)
                      <span className="block text-lg font-normal">Only we read this. It is never shown.</span>
                      <textarea value={form.help_note} maxLength={1000} rows={4} onChange={(e) => put({ help_note: e.target.value })} className={cn(box, "py-3 font-normal")} />
                    </label>
                  )}
                </div>
              )}
              <label className="flex cursor-pointer gap-3">
                <input type="checkbox" checked={agreed} onChange={(e) => { setAgreed(e.target.checked); setProblem(""); }} className="mt-0.5 h-6 w-6 shrink-0 accent-rose-700" />
                <span className="leading-snug">We both agree to have our names, story and photo shown in the Marriage Ledger, which anyone can see. They stay even if we close our accounts, unless we ask to take them down.</span>
              </label>
              {problem && <p role="alert" className="rounded-xl bg-white px-4 py-3 font-bold text-red-700">{problem}</p>}
              <button type="submit" disabled={sending} className={cn(button, "w-full sm:w-auto")}>{sending ? "Sending..." : before === "waiting" ? "Save changes" : "Send our story"}</button>
            </form>
          )}
        </div>
      </main>
    </>
  );
}
