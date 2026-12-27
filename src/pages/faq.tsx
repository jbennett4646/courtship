import { useEffect, useRef, useState } from "react";
import Head from "next/head";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { KnightBust } from "@/components/join/art";
import { Fonts } from "@/components/join/shared";
import { FAQ } from "@/lib/faq";
import { cn } from "@/lib/utils";

export default function FAQPage() {
  const [at, setAt] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const answer = useRef<HTMLDivElement>(null);

  // Start each answer at its top, and keep its question in view in the list.
  // Only these two boxes scroll, never the page.
  useEffect(() => {
    answer.current?.scrollTo(0, 0);
    const box = list.current;
    const item = box?.children[at] as HTMLElement | undefined;
    if (!box || !item) return;
    const top = item.offsetTop - box.offsetTop;
    if (top < box.scrollTop) box.scrollTop = top;
    else if (top + item.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = top + item.offsetHeight - box.clientHeight + 16;
  }, [at]);

  return (
    <>
      <Head>
        <title>Questions and answers | Courtingly</title>
        <meta name="description" content="How Courtingly works: joining, courtship, privacy and more" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preload" href="/fonts/alegreya-sans-400.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </Head>
      <Fonts families="family=Grenze+Gotisch:wght@500" />
      <div className="flex h-[100dvh] min-h-[780px] flex-col bg-white lg:min-h-[700px]">
        <Header />
        <main className="min-h-0 flex-1 bg-[#4c0519] font-alegreya lining-nums">
          <div className="mx-auto flex h-full max-w-[1200px] flex-col-reverse lg:flex-row lg:gap-14 lg:px-10 lg:pt-9">
            <div className="flex h-[186px] shrink-0 flex-col bg-[#33030f] lg:h-auto lg:w-[360px] lg:bg-transparent">
              <h1 className="sr-only text-[#ffe3b0] [font-family:'Grenze_Gotisch',Georgia,serif] lg:not-sr-only lg:!mb-4 lg:text-[58px] lg:font-medium lg:leading-none">Ask a knight</h1>
              <ul ref={list} className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-[18px] pb-3 pt-1.5 [scrollbar-color:#a8576b_transparent] [scrollbar-width:thin] lg:pb-8 lg:pl-1 lg:pr-2">
                {FAQ.map(({ question }, i) => (
                  <li key={question} className="border-b border-[#5c1428] last:border-0 lg:border-0">
                    <button
                      type="button"
                      aria-pressed={i === at}
                      onClick={() => setAt(i)}
                      className={cn(
                        "flex min-h-[46px] w-full items-center gap-3.5 rounded py-1.5 text-left text-[17px] leading-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ffd166] lg:text-lg lg:leading-tight",
                        i === at ? "font-bold text-[#ffd166]" : "font-medium text-[#ffe3e7] hover:text-[#ffd166]"
                      )}
                    >
                      <span aria-hidden="true" className={cn("ml-0.5 h-[9px] w-[9px] shrink-0 rotate-45 border-2", i === at ? "border-[#ffd166] bg-[#ffd166]" : "border-[#a8576b]")} />
                      {question}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex min-h-0 min-w-0 flex-1 flex-col px-3.5 pt-3.5 lg:px-0 lg:pt-0">
              <div className="relative flex min-h-0 flex-col rounded-[22px] bg-[#fbf0d9] text-[#3a2212] shadow-[inset_0_0_34px_rgba(140,90,30,.22),0_16px_34px_rgba(20,0,6,.4)] lg:rounded-[26px]">
                {/* Long answers fade out above the button, to show there's more. */}
                <div ref={answer} aria-live="polite" className="overflow-y-auto overscroll-contain px-5 pb-7 [mask-image:linear-gradient(#000_calc(100%-28px),transparent)] pt-5 [scrollbar-color:#c9a463_transparent] [scrollbar-width:thin] lg:px-10 lg:pt-8">
                  <h2 className="mb-2.5 text-[25px] font-extrabold leading-[1.1] text-rose-800 lg:mb-3 lg:text-[33px]">{FAQ[at].question}</h2>
                  <div className="space-y-3 text-[17px] font-medium leading-normal lg:text-[19px]">
                    {FAQ[at].answer.map(({ text, steps }) => (
                      <div key={text}>
                        <p>{text}</p>
                        {steps && (
                          <ol className="mt-1.5 list-decimal space-y-1 pl-6">
                            {steps.map((step) => (
                              <li key={step}>{step}</li>
                            ))}
                          </ol>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="shrink-0 px-5 pb-4 pt-1 lg:px-10 lg:pb-7">
                  <button
                    type="button"
                    onClick={() => setAt((at + 1) % FAQ.length)}
                    className="min-h-[46px] rounded-xl bg-rose-700 px-6 text-[17px] font-bold text-white hover:bg-rose-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#f2b83c] lg:min-h-[50px]"
                  >
                    Next question
                  </button>
                </div>
                <span aria-hidden="true" className="absolute -bottom-[23px] right-[104px] h-[25px] w-8 bg-[#f6e6c6] [clip-path:polygon(0_0,100%_0,100%_100%)] lg:-bottom-[33px] lg:right-[226px] lg:h-[35px] lg:w-11" />
              </div>
              <div className="flex min-h-[112px] flex-[1_0_112px] items-end justify-end overflow-hidden pr-3.5 lg:min-h-[210px] lg:flex-[1_0_210px] lg:pr-11">
                <KnightBust className="-mb-[38px] h-[158px] shrink-0 lg:-mb-[52px] lg:h-[300px]" />
              </div>
            </div>
          </div>
        </main>
        <Footer compact />
      </div>
    </>
  );
}
