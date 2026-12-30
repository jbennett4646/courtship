import { useEffect, useRef, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import Header from "@/components/Header";
import { LedgerWindow } from "@/components/LedgerWindow";
import { Fonts } from "@/components/join/shared";
import { COUPLES, SAMPLES } from "@/lib/couples";
import type { OwnerPageContent } from "@/lib/ownerPages";
import { supabase } from "@/lib/supabase";

const SHARE =
  "mailto:josh@joshwbennett.com?subject=" +
  encodeURIComponent("Our Courtingly Marriage Story") +
  "&body=" +
  encodeURIComponent(
    [
      "Wife's full name (with maiden name if you like):",
      "Husband's full name:",
      "Month and year you married:",
      "Picture for your pane (rings, castle, heart, tree or cross):",
      "",
      "Our story:",
      "",
      "",
      "We both agree to have our names and story shown on Courtingly's Marriage Ledger page, which anyone can see. (yes or no):",
    ].join("\n")
  );

export default function MarriageLedger() {
  const [couples, setCouples] = useState(COUPLES);
  const [chosen, setChosen] = useState(COUPLES.length - 1); // the newest
  const story = useRef<HTMLDivElement>(null);

  // Help for couples in the Ledger. Empty for everyone but the owner until it's on.
  const [gift, setGift] = useState<OwnerPageContent | null>(null);
  useEffect(() => {
    supabase.auth.getSession().then(() =>
      supabase.rpc("owner_page", { page: "family-gift" }).then(({ data }) => setGift(data as OwnerPageContent | null))
    );
  }, []);

  useEffect(() => {
    const live = /(^|\.)courtingly\.love$/.test(window.location.hostname);
    if (live || !new URLSearchParams(window.location.search).has("sample")) return;
    setCouples(SAMPLES);
    setChosen(0);
  }, []);

  const choose = (i: number) => {
    setChosen(i);
    // On a phone the story sits below the window, so bring it into view.
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    requestAnimationFrame(() => story.current?.scrollIntoView({ block: "nearest", behavior: calm ? "auto" : "smooth" }));
  };

  const couple = couples[chosen];
  return (
    <>
      <Head>
        <title>Marriage Ledger | Courtingly</title>
        <meta name="description" content="The husbands and wives who met on Courtingly" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <Fonts families="family=Grenze+Gotisch:wght@500" />
      <div className="bg-white">
        <Header />
      </div>
      <main className="flex-1 bg-[#24101a] font-alegreya text-[#ffe9ec]">
        <div className="mx-auto grid max-w-[1120px] gap-x-20 px-5 py-9 sm:px-8 lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)] lg:grid-rows-[1fr_auto_1fr] lg:py-12">
          <div className="text-center lg:col-start-2 lg:self-end lg:text-left">
            <h1 className="text-[52px] font-medium leading-none text-[#ffd166] [font-family:'Grenze_Gotisch',Georgia,serif] lg:text-[68px]">Marriage Ledger</h1>
            <p className="mx-auto mt-4 max-w-[24em] text-[22px] font-medium leading-snug lg:mx-0 lg:mt-5 lg:text-[26px]">
              Every couple who meets here and marries lights a pane in the window.
            </p>
          </div>

          <div className="mx-auto mt-7 w-full max-w-[460px] lg:col-start-1 lg:row-span-3 lg:row-start-1 lg:mt-0 lg:max-w-none lg:self-center">
            <LedgerWindow couples={couples} chosen={chosen} onChoose={choose} shareHref={SHARE} />
          </div>

          <div className="mt-8 text-center lg:col-start-2 lg:mt-4 lg:text-left">
            <p className="mx-auto max-w-[27em] text-xl leading-normal lg:mx-0">
              {couples.length > 0
                ? "Tap a lit pane to read their story. If you met your husband or wife on Courtingly, we would love to add yours."
                : "Did you meet your husband or wife on Courtingly? Be the first to light a pane, and tell others how God brought you together."}
            </p>
            <a
              href={SHARE}
              className="mt-6 inline-flex min-h-[56px] items-center justify-center rounded-xl bg-[#ffd166] px-8 text-[21px] font-bold text-[#2a1016] hover:bg-[#ffdc8a] focus:outline-none focus-visible:ring-4 focus-visible:ring-white"
            >
              Light your pane
            </a>
            <p className="mt-3 text-lg">
              Or write to <span className="whitespace-nowrap">josh@joshwbennett.com</span>
            </p>
            {gift && (
              <section className="mx-auto mt-8 max-w-[27em] rounded-2xl border-2 border-[#ffd166] px-6 py-5 lg:mx-0">
                {!gift.shown && <p className="mb-2 text-lg font-bold text-[#ffd166]">Draft. Only you can see this box.</p>}
                <h2 className="text-[26px] font-bold leading-tight">{gift.title}</h2>
                <p className="mt-1.5 text-xl leading-normal">{gift.lead}</p>
                <Link href="/draft/family-gift" className="mt-1 inline-flex min-h-[44px] items-center text-xl font-bold text-[#ffd166] underline underline-offset-4 focus:outline-none focus-visible:ring-4 focus-visible:ring-white">
                  How it works
                </Link>
              </section>
            )}
          </div>

          <div ref={story} aria-live="polite" className="scroll-my-6 lg:col-start-2 lg:self-start">
            {couple && (
              <article className="mt-8 rounded-2xl bg-[#fbeed5] px-6 py-6 text-[#2a1016] sm:px-7">
                <h2 className="break-words text-[32px] font-medium leading-tight text-[#9f1239] [font-family:'Grenze_Gotisch',Georgia,serif]">
                  {couple.wife} &amp; {couple.husband}
                </h2>
                <p className="mt-1 text-lg">Married {couple.married}</p>
                <p className="mt-3 whitespace-pre-line break-words text-[19px] leading-normal">{couple.story}</p>
              </article>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
