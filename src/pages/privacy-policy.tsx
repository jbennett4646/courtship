import { useEffect, useRef } from "react";
import Head from "next/head";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { Fonts, HEART } from "@/components/join/shared";
import { RichText } from "@/components/RichText";
import { wordsOf, type Words } from "@/lib/pageWords";
import { wordsFor } from "@/lib/server/words";
import { cn } from "@/lib/utils";

// Marks on the rolled paper, repeating every GRAIN_REPEAT pixels. They move with
// the page, as do the ridges on the handles, so both rolls look like they turn.
const GRAIN_REPEAT = 120;
const GRAIN = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="700" height="${GRAIN_REPEAT}" fill="none" stroke="#7a4a1c"><path stroke-width="1.6" opacity=".5" d="M0 11h190M260 11h440M0 47h420M470 47h230M0 88h90M150 88h550"/><path opacity=".35" d="M60 24h330M430 31h270M0 63h260M330 70h250M90 102h400M540 109h160"/></svg>`
)}")`;

// One roll of the scroll. Paper winds onto the top roll as it leaves the bottom
// one, so the top grows and the bottom shrinks. The half of the strip nearest the
// text is see-through, so the paper always meets the roll.
function Roll({ bottom = false }: { bottom?: boolean }) {
  const wound = bottom ? "(1 - var(--read))" : "var(--read)";
  const handle = "h-[46%] w-4 shrink-0 bg-[#d99a24] sm:w-8";
  const ridges = {
    backgroundImage: "linear-gradient(rgba(90,45,0,.45),transparent 35%,rgba(255,240,190,.35) 50%,transparent 65%,rgba(90,45,0,.5)),repeating-linear-gradient(#0000 0 6px,rgba(110,60,0,.4) 6px 8px)",
    backgroundPosition: "0 0, 0 calc(0px - var(--turn))",
  };
  return (
    <div
      aria-hidden="true"
      className={cn(
        "sticky z-10 flex h-[68px] items-center sm:h-[92px] print:hidden",
        bottom ? "bottom-0 bg-[linear-gradient(transparent_50%,#4c0519_50%)]" : "top-0 bg-[linear-gradient(#4c0519_50%,transparent_50%)]"
      )}
    >
      <div className="flex w-full items-center [--least:30px] [--most:26px] sm:[--least:42px] sm:[--most:34px]" style={{ height: `calc(var(--least) + var(--most) * ${wound})` }}>
        <span className={cn(handle, "rounded-l-xl")} style={ridges} />
        <span
          className={cn("relative h-full flex-1 overflow-hidden rounded-[7px]", bottom ? "shadow-[0_-8px_14px_rgba(60,20,10,.28)]" : "shadow-[0_8px_14px_rgba(60,20,10,.34)]")}
          style={{ backgroundColor: "#f3dfb4", backgroundImage: GRAIN, backgroundPosition: "0 calc(0px - var(--turn))" }}
        >
          <span className="absolute inset-0 bg-[linear-gradient(rgba(96,50,12,.55),rgba(96,50,12,.12)_22%,rgba(255,250,230,.55)_42%,rgba(96,50,12,.1)_66%,rgba(96,50,12,.6))]" />
        </span>
        <span className={cn(handle, "rounded-r-xl")} style={ridges} />
      </div>
    </div>
  );
}

export const getStaticProps = wordsFor("privacy");

export default function PrivacyPolicy({ saved }: { saved?: Words | null }) {
  const { fields: w, items: sections } = wordsOf("privacy", saved);
  const page = useRef<HTMLElement>(null);

  // Turn the rolls as the paper moves. Written straight to the page, without
  // re-rendering, to keep up with fast scrolling.
  useEffect(() => {
    const el = page.current;
    if (!el) return;
    let frame = 0;
    const turn = () => {
      frame = 0;
      const length = el.scrollHeight - el.clientHeight;
      const at = Math.min(Math.max(el.scrollTop, 0), length);
      el.style.setProperty("--read", String(length > 0 ? at / length : 0));
      el.style.setProperty("--turn", `${at % GRAIN_REPEAT}px`);
    };
    const onScroll = () => {
      frame ||= requestAnimationFrame(turn);
    };
    turn();
    el.focus({ preventScroll: true }); // so arrow keys and the space bar scroll it
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <>
      <Head>
        <title>Privacy Policy | Courtingly</title>
        <meta name="description" content="How Courtingly collects, uses and protects your information" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preload" href="/fonts/alegreya-sans-400.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </Head>
      <Fonts families="family=Grenze+Gotisch:wght@500" />
      {/* The header and footer stay put; only the paper between them moves. */}
      <div className="flex h-[100dvh] flex-col bg-white print:block print:h-auto">
        <Header />
        <main
          ref={page}
          tabIndex={-1}
          className="min-h-0 flex-1 overflow-y-auto font-alegreya lining-nums overscroll-contain bg-[#4c0519] outline-none [--read:0] [--turn:0px] [scrollbar-color:#a8576b_#4c0519] motion-safe:scroll-smooth print:overflow-visible print:bg-white"
        >
          <div className="mx-auto flex max-w-[1120px] justify-center gap-14 px-2 sm:px-6 lg:px-10">
            <nav aria-label="Sections of this policy" className="sticky top-0 hidden w-[250px] shrink-0 self-start pt-24 lg:block print:hidden">
              {sections.map(({ heading }, i) => (
                <a key={i} href={`#part-${i + 1}`} className="flex min-h-[44px] items-center text-lg font-medium leading-tight text-[#ffe3e7] hover:text-[#ffd166] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd166]">
                  {heading}
                </a>
              ))}
            </nav>

            <article className="w-full min-w-0 max-w-[760px]">
              <Roll />
              <div className="mx-[26px] -my-[34px] bg-[#fbf0d9] px-[22px] pb-20 pt-[72px] text-[17px] font-medium leading-normal text-[#3a2212] shadow-[inset_16px_0_18px_-14px_rgba(140,90,30,.35),inset_-16px_0_18px_-14px_rgba(140,90,30,.35)] sm:mx-12 sm:-my-[46px] sm:px-14 sm:pb-28 sm:pt-[104px] sm:text-lg sm:leading-relaxed">
                <h1 className="text-center text-[46px] font-medium leading-none text-rose-800 [font-family:'Grenze_Gotisch',Georgia,serif] sm:text-[66px]">Privacy Policy</h1>
                <p className="mb-6 mt-2 text-center text-base text-[#6b4a2e]">{w.updated}</p>
                <p>{w.intro}</p>
                {sections.map(({ heading, text }, i) => (
                  <section key={i} id={`part-${i + 1}`} className="scroll-mt-[60px] pt-8 sm:scroll-mt-[84px]">
                    <h2 className="mb-2 text-[23px] font-extrabold leading-tight text-rose-800 sm:text-[27px]">{heading}</h2>
                    <div className="space-y-3"><RichText text={text} /></div>
                  </section>
                ))}
                <p className="mt-10 text-center font-bold">{w.closing}</p>
                <svg viewBox="0 0 100 100" className="mx-auto mt-5 w-[104px]" aria-hidden="true">
                  <path d="M50 3c8 0 10 7 17 8s13-3 18 4 0 12 4 19 9 9 8 17-8 9-9 16 3 14-4 19-12 0-19 4-8 8-16 7-9-7-16-8-14 3-19-4 0-12-4-19S2 58 3 50s8-9 9-16-3-13 4-19 12 0 19-4 7-8 15-8Z" fill="#9f1239" />
                  <circle cx="50" cy="50" r="31" fill="none" stroke="#e11d48" strokeWidth="3.5" />
                  <path d={HEART} fill="#ffd9de" transform="translate(29 28) scale(1.75)" />
                </svg>
              </div>
              <Roll bottom />
            </article>
          </div>
        </main>
        <Footer compact />
      </div>
    </>
  );
}
