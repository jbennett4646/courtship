import React, { useEffect, useState } from "react";
import Head from "next/head";
import Header from "@/components/Header";
import { CastleHills } from "@/components/CastleHills";
import Link from "next/link";
import { FaScroll, FaCrown } from "react-icons/fa";
import { GiCrownedHeart, GiCastle } from "react-icons/gi";
import { nextStep } from "@/lib/journey";
import { paragraphs, wordsOf, type Words } from "@/lib/pageWords";
import { wordsFor } from "@/lib/server/words";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const button =
  "inline-flex min-h-[54px] items-center justify-center rounded-lg px-8 text-lg font-semibold focus:outline-none focus-visible:ring-4 focus-visible:ring-[#f2b83c] focus-visible:ring-offset-2";
const heading = "text-balance text-[32px] font-bold leading-[1.08] tracking-[-0.025em] md:text-[46px]";

export const getStaticProps = wordsFor("home");

export default function Home({ saved }: { saved?: Words | null }) {
  const w = wordsOf("home", saved).fields;
  const [firstWords, ...moreWords] = paragraphs(w.mission);
  // Worked out ahead of the click, so the buttons go straight to the right
  // page. Until then /join is safe: it does the same check itself.
  const [journey, setJourney] = useState("/join");
  useEffect(() => {
    nextStep().then(setJourney).catch(() => {});
    // Signing out here leaves this page open.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") setJourney("/auth?tab=register");
    });
    return () => subscription.unsubscribe();
  }, []);

  return (
    <>
      <Head>
        <title>Courtingly</title>
        <meta name="description" content="A unique dating platform that connects individuals through a medieval-themed experience" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="bg-background min-h-screen flex flex-col">
        <Header />
        <main className="flex-1">
          <section className="relative overflow-hidden bg-gradient-to-b from-white to-[#fdecef] px-5 pb-[250px] pt-12 text-center md:px-10 md:pb-[max(350px,27vw)] md:pt-[72px]">
            <CastleHills className="absolute inset-x-0 bottom-0 h-[230px] w-full md:h-[max(330px,25.8vw)]" />
            <div className="relative mx-auto max-w-[860px]">
              <GiCrownedHeart aria-hidden="true" className="mx-auto h-[84px] w-[84px] text-primary md:h-[108px] md:w-[108px]" />
              <h1 className="mt-5 text-balance text-[38px] font-bold leading-[1.05] tracking-[-0.03em] text-[#16090c] md:text-[68px]">
                {w.heading}
              </h1>
              <p className="mx-auto mb-7 mt-5 max-w-[34em] text-balance text-lg leading-normal text-[#5a4449] md:text-[21px]">
                {w.line}
              </p>
              <Link href={journey} className={cn(button, "bg-primary text-primary-foreground hover:bg-primary/90")}>
                {w.button}
              </Link>
            </div>
          </section>

          <section className="bg-[#e8748c]">
            <div className="rounded-t-[28px] bg-white px-5 py-14 md:rounded-t-[48px] md:px-10 md:py-24">
              <div className="mx-auto grid max-w-[1080px] gap-5 md:grid-cols-[4fr_7fr] md:gap-[72px]">
                <h2 className={cn(heading, "text-rose-700")}>{w.missionHeading}</h2>
                <div className="flex flex-col gap-5">
                  <p className="text-pretty text-xl font-medium leading-[1.45] text-[#16090c] md:text-2xl md:leading-[1.45]">
                    {firstWords}
                  </p>
                  {moreWords.map((p, i) => (
                    <p key={i} className="text-pretty text-[17px] leading-[1.65] text-[#43343a] md:text-lg md:leading-[1.65]">{p}</p>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="bg-[#fdecef] px-5 py-14 md:px-10 md:py-[88px]">
            <div className="mx-auto max-w-[1080px]">
              <h2 className={cn(heading, "mb-7 text-[#16090c] md:mb-12")}>{w.reasonsHeading}</h2>
              <div className="grid gap-8 md:grid-cols-3 md:gap-12">
                {[FaCrown, FaScroll, GiCastle].map((Icon, i) => (
                  <div key={i} className="flex gap-[18px] md:flex-col">
                    <Icon aria-hidden="true" className="h-11 w-11 shrink-0 text-primary md:h-14 md:w-14" />
                    <div>
                      <h3 className="text-[22px] font-bold tracking-[-0.01em] text-[#16090c]">{w[`reason${i + 1}`]}</h3>
                      <p className="mt-2 text-pretty text-[17px] leading-relaxed text-[#5a4449]">{w[`reason${i + 1}Text`]}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="bg-rose-700 px-5 py-[60px] text-center md:px-10 md:py-[92px]">
            <div className="mx-auto max-w-[800px]">
              <h2 className="text-balance text-[34px] font-bold leading-[1.08] tracking-[-0.025em] text-white md:text-[52px]">
                {w.closingHeading}
              </h2>
              <p className="mx-auto mb-7 mt-[18px] text-balance text-lg leading-normal text-[#ffe4e8] md:text-xl">
                {w.closing}
              </p>
              <Link href={journey} className={cn(button, "bg-white text-rose-800 hover:bg-rose-50 focus-visible:ring-offset-rose-700")}>
                {w.closingButton}
              </Link>
            </div>
          </section>
        </main>
      </div>
    </>
  );
}