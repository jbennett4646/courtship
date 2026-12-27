import { useEffect, useRef, useState } from "react";
import Head from "next/head";
import Header from "@/components/Header";
import { Helmet } from "@/components/join/art";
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
      </Head>
      <Fonts families="family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,800&family=Figtree:wght@400;500;600" />
      <div className="flex h-[100dvh] min-h-[720px] flex-col bg-white">
        <Header />
        <main className="flex min-h-0 flex-1 flex-col-reverse bg-[#9bd1ff] text-stone-900 [font-family:'Bricolage_Grotesque',Figtree,system-ui,sans-serif] lg:flex-row lg:gap-11 lg:px-12 lg:pt-9 xl:px-20">
          <div className="flex h-[186px] shrink-0 flex-col bg-stone-900 pt-3.5 lg:h-auto lg:w-[400px] lg:bg-transparent lg:pt-0">
            <h1 className="sr-only lg:not-sr-only lg:!mb-5 lg:text-[46px] lg:font-extrabold lg:leading-none lg:tracking-[-0.03em]">Ask a knight</h1>
            <ul ref={list} className="min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain px-3.5 pb-5 lg:px-1 lg:pb-8">
              {FAQ.map(({ question }, i) => (
                <li key={question}>
                  <button
                    type="button"
                    aria-pressed={i === at}
                    onClick={() => setAt(i)}
                    className={cn(
                      "min-h-[48px] w-full rounded-2xl px-4 py-2.5 text-left text-base font-semibold leading-tight focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-rose-600 lg:px-[18px] lg:text-[17px]",
                      i === at ? "bg-[#ffd166] lg:bg-stone-900 lg:text-white" : "bg-white hover:bg-stone-100"
                    )}
                  >
                    {question}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex min-h-0 min-w-0 flex-1 flex-col px-3.5 pt-3.5 lg:px-0 lg:pt-0">
            <div className="relative flex min-h-0 max-w-[900px] flex-col rounded-[26px] bg-white lg:rounded-[34px]">
              <div ref={answer} aria-live="polite" className="overflow-y-auto overscroll-contain px-5 pb-3 pt-5 lg:px-10 lg:pb-5 lg:pt-9">
                <h2 className="mb-3 text-[27px] font-extrabold leading-[1.05] tracking-[-0.02em] lg:mb-4 lg:text-[38px]">{FAQ[at].question}</h2>
                <div className="space-y-3 text-[17px] leading-relaxed [font-family:Figtree,system-ui,sans-serif] lg:text-[19px]">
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
              <button
                type="button"
                onClick={() => setAt((at + 1) % FAQ.length)}
                className="mx-5 mb-4 mt-2 min-h-[48px] shrink-0 self-start rounded-2xl bg-stone-900 px-6 text-[17px] font-semibold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-rose-500 lg:mx-10 lg:mb-7 lg:min-h-[52px]"
              >
                Next question
              </button>
              <span aria-hidden="true" className="absolute -bottom-6 right-[104px] h-7 w-9 bg-white [clip-path:polygon(0_0,100%_0,100%_100%)] lg:-bottom-9 lg:right-[200px] lg:h-10 lg:w-12" />
            </div>
            <div className="flex min-h-[96px] max-w-[900px] flex-[1_0_96px] items-end justify-end overflow-hidden pr-3 lg:min-h-[200px] lg:flex-[1_0_200px] lg:pr-9">
              <Helmet className="-mb-3 h-[104px] lg:-mb-6 lg:h-[235px]" />
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
