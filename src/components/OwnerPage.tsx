import { useEffect, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import Header from "@/components/Header";
import { useShownPages } from "@/hooks/useShownPages";
import type { OwnerPageContent } from "@/lib/ownerPages";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const CONTACT = "josh@joshwbennett.com";

// The photo's white backdrop fades into the page.
const FADE = "linear-gradient(to right, transparent, #000 17%, #000 84%, transparent), linear-gradient(to bottom, transparent, #000 5%)";

const words = (text: string) =>
  text.split(/(\[\[.*?\]\])/).map((part, i) =>
    part.startsWith("[[") ? <mark key={i} className="rounded-sm bg-[#ffe9a8] px-0.5 text-[#22120f] [box-decoration-break:clone]">{part.slice(2, -2)}</mark> : part
  );

export function OwnerPage({ name }: { name: string }) {
  const giving = useShownPages().includes("give") && name === "family-gift";
  const [page, setPage] = useState<OwnerPageContent | null | "failed">();

  useEffect(() => {
    if (!name) return;
    // Wait for the sign-in to load, or the owner would be treated as a visitor.
    supabase.auth.getSession().then(() =>
      supabase.rpc("owner_page", { page: name }).then(({ data, error }) => {
        if (error) console.error("Couldn't load this page:", error);
        setPage(error ? "failed" : (data as OwnerPageContent | null));
      })
    );
  }, [name]);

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

  return (
    <>
      <Head>
        <title>{`${page.title} | Courtingly`}</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="bg-white"><Header /></div>
      <main className="flex-1 bg-white font-alegreya text-[20px] leading-normal text-[#22120f] lg:text-[23px]">
        {!page.shown && (
          <p className="bg-[#ffe9a8] px-5 py-3 text-center text-lg font-medium leading-snug">Only you can see this page. It&apos;s switched off for everyone else.</p>
        )}
        <div className={cn("mx-auto max-w-[1320px] overflow-hidden", page.photo && "lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:items-end")}>
          <div className={cn("px-5 pt-9 sm:px-10 lg:pl-12", page.photo ? "pb-3 lg:self-center lg:py-9 lg:pr-0" : "mx-auto max-w-[1080px] pb-10 lg:py-16 lg:pl-10")}>
            <h1 className="text-balance text-[52px] font-extrabold leading-[.95] tracking-[-0.02em] lg:text-[80px]">{page.title}</h1>
            <p className="mt-5 max-w-[24em] text-[22px] leading-[1.4] lg:text-[26px]">{words(page.lead)}</p>
          </div>
          {page.photo && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={page.photo}
              alt={page.photoAlt ?? ""}
              className="-ml-[14%] block w-[128%] max-w-none sm:ml-0 sm:w-full"
              style={{ maskImage: FADE, WebkitMaskImage: FADE, maskComposite: "intersect", WebkitMaskComposite: "source-in" }}
            />
          )}
        </div>
        {page.band && (
          <div className="bg-[#4c0519] px-5 py-8 text-white lg:py-12">
            <p className="mx-auto max-w-[26em] text-balance text-center text-[26px] font-medium leading-tight lg:text-[38px]">{words(page.band)}</p>
          </div>
        )}
        <div className="mx-auto max-w-[1080px] px-5 py-11 sm:px-10 lg:py-20">
          {page.sections.map(({ heading, paragraphs, write }, i) => (
            <section key={i} className="border-b border-[#e6d9d6] py-8 first:pt-0 last:border-0 last:pb-0 md:grid md:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] md:gap-10 lg:py-10">
              <h2 className="mb-2.5 text-[29px] font-extrabold leading-[1.08] text-rose-800 lg:text-[38px]">{heading}</h2>
              <div>
                {paragraphs.map((p, n) => <p key={n} className="mb-4 last:mb-0">{words(p)}</p>)}
                {write && (
                  <>
                    <a href={`mailto:${CONTACT}`} className="mt-5 inline-flex min-h-[54px] items-center justify-center rounded-xl bg-rose-700 px-8 text-[20px] font-bold text-white hover:bg-rose-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-300">Write to me</a>
                    <p className="mt-3 text-lg">{CONTACT}</p>
                  </>
                )}
              </div>
            </section>
          ))}
          {giving && <Link href="/give" className="mt-8 inline-flex min-h-[54px] items-center justify-center rounded-xl bg-rose-700 px-8 text-[20px] font-bold text-white hover:bg-rose-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-300">Give to help a new family</Link>}
        </div>
      </main>
    </>
  );
}
