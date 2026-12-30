import Head from "next/head";
import Link from "next/link";
import { Home, Pencil, ToggleRight, Users } from "lucide-react";
import { DeskArt } from "@/components/desk/DeskArt";
import { primary } from "@/components/courtship/parts";
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { quiet } from "@/components/courtship/parts";
import { cn } from "@/lib/utils";

export const TABS = [
  { key: "today", name: "Today", icon: Home },
  { key: "words", name: "Words", icon: Pencil },
  { key: "people", name: "People", icon: Users },
  { key: "switches", name: "Switches", icon: ToggleRight },
] as const;
export type Tab = (typeof TABS)[number]["key"];

export const CARD = "overflow-hidden rounded-2xl bg-white shadow-md shadow-stone-900/10";
export const small = "inline-flex min-h-[46px] items-center justify-center rounded-xl px-5 font-semibold focus:outline-none focus-visible:ring-4 focus-visible:ring-rose-300 disabled:opacity-50";
export const red = cn(small, "bg-rose-700 text-white hover:bg-rose-800");
export const plain = cn(small, "border border-stone-400 bg-white hover:bg-stone-50");

// The top of every desk page, and the tabs. `problem` replaces the page.
export function Desk({ tab, title, line, hideTabs, problem, children }: { tab: Tab; title: string; line: string; hideTabs?: boolean; problem?: "private" | "failed" | null; children: React.ReactNode }) {
  return (
    <>
      <Head>
        <title>Owner desk | Courtingly</title>
        <meta name="robots" content="noindex" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="flex-1 bg-[#f5f2f1] pb-28 text-stone-900">
        <div className="relative overflow-hidden bg-[#4c0519] text-white">
          <DeskArt />
          <div className="relative mx-auto max-w-[1100px] px-[18px] pb-24 pt-2.5 md:pb-[66px]">
            <div className="flex items-center justify-between font-semibold">
              <span>Courtingly</span>
              <Link href="/" className="inline-flex min-h-[44px] items-center text-[#ffd9de] underline underline-offset-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f2b83c]">See the site</Link>
            </div>
            <h1 className="mt-3 text-[31px] font-bold leading-[1.08] tracking-[-0.025em] md:text-[42px]">{title}</h1>
            <p className="mt-1 text-lg text-[#ffe4e8]">{line}</p>
          </div>
        </div>
        <main className="mx-auto max-w-[1100px] px-4 pt-6">
          {problem === "private" ? (
            <div className="py-14 text-center">
              <p>This page is only for the owner of Courtingly. If that&apos;s you, sign in with your owner account.</p>
              <Link href="/auth" className={cn(primary, "mt-5")}>Sign in</Link>
            </div>
          ) : problem === "failed" ? (
            <p className="py-14 text-center">This couldn&apos;t load. Check your connection and refresh.</p>
          ) : (
            children
          )}
        </main>
      </div>
      {!hideTabs && !problem && (
        <nav aria-label="Owner desk" className="fixed inset-x-0 bottom-0 z-30 mx-auto grid grid-cols-4 border-t border-stone-300 bg-white pb-[env(safe-area-inset-bottom)] md:bottom-3.5 md:max-w-[520px] md:rounded-2xl md:border md:shadow-xl md:shadow-stone-900/15">
          {TABS.map(({ key, name, icon: Icon }) => (
            <Link key={key} href={key === "today" ? "/desk" : `/desk?tab=${key}`} aria-current={key === tab ? "page" : undefined} className={cn("flex min-h-[64px] flex-col items-center justify-center gap-0.5 text-sm font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-rose-700", key === tab ? "text-rose-700" : "text-stone-600 hover:text-stone-900")}>
              <Icon className="h-6 w-6" aria-hidden="true" />
              {name}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}

export type Question = { title: string; text: string; yes: string; run: () => Promise<boolean> };

// Asks before anything that reaches a member or can't be undone.
export function Confirm({ question, busy, onAnswer }: { question: Question | null; busy: boolean; onAnswer: (yes: boolean) => void }) {
  return (
    <AlertDialog open={!!question} onOpenChange={(open) => !open && !busy && onAnswer(false)}>
      <AlertDialogContent className="w-[calc(100%-2rem)] max-w-[460px] rounded-2xl p-6 text-stone-900">
        <AlertDialogTitle className="break-words text-2xl font-bold tracking-tight">{question?.title}</AlertDialogTitle>
        <AlertDialogDescription className="mt-2.5 break-words text-base text-stone-700">{question?.text}</AlertDialogDescription>
        <div className="mt-6 flex flex-col gap-2.5">
          <button type="button" disabled={busy} className={primary} onClick={() => onAnswer(true)}>{busy ? "One moment..." : question?.yes}</button>
          <button type="button" disabled={busy} className={quiet} onClick={() => onAnswer(false)}>Cancel</button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
