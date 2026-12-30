import React, { useEffect, useState } from "react";
import Head from "next/head";
import Header from "@/components/Header";
import { CastleHills } from "@/components/CastleHills";
import Link from "next/link";
import { FaScroll, FaCrown } from "react-icons/fa";
import { GiCrownedHeart, GiCastle } from "react-icons/gi";
import { nextStep } from "@/lib/journey";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const button =
  "inline-flex min-h-[54px] items-center justify-center rounded-lg px-8 text-lg font-semibold focus:outline-none focus-visible:ring-4 focus-visible:ring-[#f2b83c] focus-visible:ring-offset-2";
const heading = "text-balance text-[32px] font-bold leading-[1.08] tracking-[-0.025em] md:text-[46px]";

const REASONS = [
  { icon: FaCrown, title: "Traditional Values", text: "Embrace the timeless principles of courtship and honor in relationships" },
  { icon: FaScroll, title: "Guided Journey", text: "Navigate the path to love with purpose and dignity" },
  { icon: GiCastle, title: "Meaningful Connections", text: "Find partners who share your commitment to traditional relationship values" },
];

export default function Home() {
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
                Reviving courtship, one connection at a time
              </h1>
              <p className="mx-auto mb-7 mt-5 max-w-[34em] text-balance text-lg leading-normal text-[#5a4449] md:text-[21px]">
                Experience a return to traditional values and meaningful connections in the modern age
              </p>
              <Link href={journey} className={cn(button, "bg-primary text-primary-foreground hover:bg-primary/90")}>
                Begin Thy Journey
              </Link>
            </div>
          </section>

          <section className="bg-[#e8748c]">
            <div className="rounded-t-[28px] bg-white px-5 py-14 md:rounded-t-[48px] md:px-10 md:py-24">
              <div className="mx-auto grid max-w-[1080px] gap-5 md:grid-cols-[4fr_7fr] md:gap-[72px]">
                <h2 className={cn(heading, "text-rose-700")}>Our Sacred Mission</h2>
                <div className="flex flex-col gap-5">
                  <p className="text-pretty text-xl font-medium leading-[1.45] text-[#16090c] md:text-2xl md:leading-[1.45]">
                    At Courtingly, we are dedicated to restoring the sacred covenant of marriage and embracing the timeless virtues of courtship, hierarchy, and family legacy. Rooted in Christendom and guided by faith, our mission is to offer an alternative to the fleeting, superficial connections of modern dating platforms.
                  </p>
                <p className="text-pretty text-[17px] leading-[1.65] text-[#43343a] md:text-lg md:leading-[1.65]">
                  In a world saturated with apps that reduce relationships to fleeting sexual encounters and empower ideologies that undermine biblical roles, Courtingly stands as a beacon of tradition and intentionality. We honor God&apos;s divine design—Christ as the head of man, man as the head of woman, and the family as the foundation of a thriving society.
                </p>
                <p className="text-pretty text-[17px] leading-[1.65] text-[#43343a] md:text-lg md:leading-[1.65]">
                  Our platform is a place where Christians across denominations can reconnect with the values of faith, family, and fidelity. By blending modern technology with the principles of arranged marriages and guided courtship, we aim to foster unions that reflect God&apos;s will—relationships built on love, virtue, and shared purpose under the guidance of wise elders and patriarchs.
                </p>
                <p className="text-pretty text-[17px] leading-[1.65] text-[#43343a] md:text-lg md:leading-[1.65]">
                  At Courtingly, we reject the chaos of hookup culture and feminist distortions, offering instead a return to the honor, dignity, and intentionality that only traditional marriage can provide. Together, we are building a legacy of strong, Christ-centered families for future generations.
                </p>
                </div>
              </div>
            </div>
          </section>

          <section className="bg-[#fdecef] px-5 py-14 md:px-10 md:py-[88px]">
            <div className="mx-auto max-w-[1080px]">
              <h2 className={cn(heading, "mb-7 text-[#16090c] md:mb-12")}>Why Choose Our Realm?</h2>
              <div className="grid gap-8 md:grid-cols-3 md:gap-12">
                {REASONS.map(({ icon: Icon, title, text }) => (
                  <div key={title} className="flex gap-[18px] md:flex-col">
                    <Icon aria-hidden="true" className="h-11 w-11 shrink-0 text-primary md:h-14 md:w-14" />
                    <div>
                      <h3 className="text-[22px] font-bold tracking-[-0.01em] text-[#16090c]">{title}</h3>
                      <p className="mt-2 text-pretty text-[17px] leading-relaxed text-[#5a4449]">{text}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="bg-rose-700 px-5 py-[60px] text-center md:px-10 md:py-[92px]">
            <div className="mx-auto max-w-[800px]">
              <h2 className="text-balance text-[34px] font-bold leading-[1.08] tracking-[-0.025em] text-white md:text-[52px]">
                Reclaim God&apos;s Design for Marriage
              </h2>
              <p className="mx-auto mb-7 mt-[18px] text-balance text-lg leading-normal text-[#ffe4e8] md:text-xl">
                Join those who honor Christ, family, community, and nation by embracing traditional relationships and family leadership.
              </p>
              <Link href={journey} className={cn(button, "bg-white text-rose-800 hover:bg-rose-50 focus-visible:ring-offset-rose-700")}>
                Answer the Call of Your Station
              </Link>
            </div>
          </section>
        </main>
      </div>
    </>
  );
}