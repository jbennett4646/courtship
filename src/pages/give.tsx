import { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { Castle } from "@/components/Castle";
import Header from "@/components/Header";
import { RichText } from "@/components/RichText";
import { Fonts } from "@/components/join/shared";
import { useShownPages } from "@/hooks/useShownPages";
import type { OwnerPageContent } from "@/lib/ownerPages";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const AMOUNTS = ["10", "25", "50", "100", "other"] as const;
type Amount = (typeof AMOUNTS)[number];
type GivePage = OwnerPageContent & { links?: Partial<Record<Amount, string>> }; // Stripe's payment pages

// More of the castle lights up for a larger gift, from the gate outward.
const ORDER = [0, 1, 2, 9, 10, 3, 4, 11, 12, 5, 7, 6, 8];
const LIT: Record<Amount, number> = { "10": 3, "25": 5, "50": 9, "100": 13, other: 7 };
const STARS = [[6, 12, 2], [14, 30, 1.4], [22, 9, 1.6], [31, 22, 1.2], [70, 10, 1.8], [79, 26, 1.3], [88, 13, 2.1], [94, 34, 1.4], [10, 48, 1.2], [90, 52, 1.5], [64, 28, 1.1], [38, 8, 1.3]];

// Gifts for new families. The payment itself happens on Stripe's own page, so
// nothing about anyone's card ever reaches this site.
export default function Give() {
  const router = useRouter();
  const thanks = router.query.thanks !== undefined; // where Stripe sends people afterward
  const familyPage = useShownPages().includes("family-gift");
  const [page, setPage] = useState<GivePage | null | "failed">();
  const [amount, setAmount] = useState<Amount>("25");

  useEffect(() => {
    // Wait for the sign-in to load, or the owner would be treated as a visitor.
    supabase.auth.getSession().then(() =>
      supabase.rpc("owner_page", { page: "give" }).then(({ data, error }) => {
        if (error) console.error("Couldn't load this page:", error);
        setPage(error ? "failed" : (data as GivePage | null));
      })
    );
  }, []);

  if (!page || page === "failed") {
    return (
      <>
        <div className="bg-white"><Header /></div>
        <main className="flex min-h-[50vh] flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
          {page === undefined ? null : page === "failed" ? (
            <p className="text-lg">This page couldn&apos;t load. Check your connection and refresh.</p>
          ) : (
            <>
              <p className="text-lg">There&apos;s nothing here right now.</p>
              <Link href="/" className="font-semibold text-rose-700 underline underline-offset-4">Go to the homepage</Link>
            </>
          )}
        </main>
      </>
    );
  }

  const lit = new Set(ORDER.slice(0, thanks ? 13 : LIT[amount]));
  const link = page.links?.[amount];
  const button = "flex min-h-[64px] items-center justify-center rounded-xl px-6 text-center text-[25px] font-extrabold focus:outline-none focus-visible:ring-4 focus-visible:ring-white";

  return (
    <>
      <Head>
        <title>{`${page.title} | Courtingly`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Fonts families="family=Grenze+Gotisch:wght@500" />
      <div className="bg-white"><Header /></div>
      <main className="flex-1 bg-white font-alegreya text-[21px] leading-normal text-[#22120f]">
        {!page.shown && (
          <p className="bg-[#ffe9a8] px-5 py-3 text-center text-lg font-medium leading-snug">Only you can see this page. It&apos;s switched off for everyone else.</p>
        )}

        <div className="relative overflow-hidden bg-[#2b0710] text-white">
          <svg aria-hidden="true" className="absolute inset-0 h-full w-full transition-opacity duration-500" style={{ opacity: 0.15 + 0.85 * (lit.size / 13) }}>
            {STARS.map(([x, y, r]) => <circle key={`${x}-${y}`} cx={`${x}%`} cy={`${y}%`} r={r} fill="#ffe4b8" />)}
          </svg>
          <div className="relative mx-auto flex max-w-[900px] flex-col items-center px-5 pt-9 text-center lg:pt-14">
            <h1 className="text-balance break-words text-[56px] font-medium leading-[.95] text-[#ffcf5c] [font-family:'Grenze_Gotisch',Georgia,serif] lg:text-[96px]">{thanks ? "Thank you" : page.title}</h1>
            <p role={thanks ? "status" : undefined} className="mt-4 max-w-[25em] text-balance text-[22px] leading-[1.4] text-[#ffeef0] lg:text-[25px]">
              {thanks ? "Your gift will help a new family begin. Stripe will email you a receipt." : page.lead}
            </p>
            <svg role="img" aria-label={thanks ? "A castle at night with every window lit." : "A castle at night. A larger gift lights more of its windows."} viewBox="470 20 340 256" className="mt-4 h-auto w-[92%] max-w-[440px] [&_path]:transition-[fill] [&_path]:duration-500">
              <Castle windows={(i) => (lit.has(i) ? "#ffcf5c" : "#3f0a1b")} />
            </svg>
          </div>
          <svg aria-hidden="true" viewBox="0 212 1280 118" preserveAspectRatio="none" className="relative -mt-[54px] block h-[84px] w-full">
            <path d="M0 330V260C220 200 420 262 640 268S1080 200 1280 250V330Z" fill="#6a1029" />
            <path d="M0 330V300C260 262 480 318 700 306S1100 270 1280 302V330Z" fill="#4c0519" />
          </svg>
        </div>

        <div className="bg-[#4c0519] px-5 pb-10 pt-3 text-white lg:pb-12">
          <div className="mx-auto flex max-w-[700px] flex-col gap-3.5 text-center">
            {thanks ? (
              <Link href="/" className={cn(button, "bg-[#ffcf5c] text-[#2b0710] hover:bg-[#ffdc85]")}>Back to Courtingly</Link>
            ) : (
              <>
                <div role="group" aria-label="Amount" className="flex flex-wrap gap-2.5">
                  {AMOUNTS.map((a) => (
                    <button key={a} type="button" aria-pressed={a === amount} onClick={() => setAmount(a)} className={cn("h-[68px] flex-[1_1_104px] rounded-xl border-2 text-[27px] font-extrabold focus:outline-none focus-visible:ring-4 focus-visible:ring-white", a === amount ? "border-[#ffcf5c] bg-[#ffcf5c] text-[#2b0710]" : "border-[#c9788a] bg-[#6a1029] hover:bg-[#7d1733]")}>
                      {a === "other" ? "Other" : `$${a}`}
                    </button>
                  ))}
                </div>
                {link ? (
                  <a href={link} className={cn(button, "bg-[#ffcf5c] text-[#2b0710] hover:bg-[#ffdc85]")}>{amount === "other" ? "Choose your amount" : `Give $${amount}`}</a>
                ) : (
                  <p className="rounded-xl border-2 border-dashed border-[#c9788a] px-4 py-4 text-xl">Giving isn&apos;t open yet.{!page.shown && " Stripe still needs to be connected."}</p>
                )}
              </>
            )}
          </div>
        </div>

        <div className="mx-auto max-w-[1080px] px-5 py-6 sm:px-10 lg:py-12">
          {page.sections.map(({ heading, paragraphs }, i) => (
            <section key={i} className="border-b border-[#e6d9d6] py-7 last:border-0 md:grid md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] md:gap-10">
              <h2 className="mb-2 text-[27px] font-extrabold leading-[1.1] text-rose-800 lg:text-[34px]">{heading}</h2>
              <div className="space-y-4"><RichText text={paragraphs.join("\n\n")} /></div>
            </section>
          ))}
          {familyPage && <Link href="/family-gift" className="inline-flex min-h-[48px] items-center font-bold text-rose-800 underline underline-offset-4">More about help for new families</Link>}
        </div>
      </main>
    </>
  );
}
