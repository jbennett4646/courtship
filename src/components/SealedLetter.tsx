import Link from "next/link";
import Logo from "@/components/Logo";
import { WaxSeal } from "@/components/WaxSeal";
import { Fonts } from "@/components/join/shared";
import { cn } from "@/lib/utils";

// Sign-in pages: a letter drawn out of its envelope. `flap` is written on the
// envelope itself.
export function SealedLetter({ title, lead, flap, children }: { title: string; lead?: React.ReactNode; flap?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-[#fdecef] font-alegreya text-[#2a1016]">
      <Fonts families="family=Grenze+Gotisch:wght@500" />
      <header className="border-b bg-white">
        <div className="container mx-auto flex px-4 py-3">
          <Link href="/" aria-label="Courtingly home" className={cn("rounded", RING)}>
            <Logo />
          </Link>
        </div>
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-8 pt-16 sm:pb-12 sm:pt-20">
        <div className="relative w-full max-w-[680px]">
          <svg viewBox="0 0 680 350" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[250px] w-full sm:h-[350px]">
            <path d="M0 150L310 10a80 80 0 0 1 60 0L680 150V350H0Z" fill="#9f1239" />
          </svg>
          <div className="relative mx-4 rounded-t-[10px] border-[1.5px] border-b-0 border-[#d9b878] bg-[#fbeed5] px-5 pb-[88px] pt-14 shadow-[0_10px_30px_rgba(76,5,25,.22),inset_0_0_40px_rgba(140,90,30,.14)] sm:mx-[50px] sm:px-16 sm:pb-[136px] sm:pt-[72px]">
            <WaxSeal mark="heart" className="absolute -top-11 left-1/2 h-[92px] w-[92px] -translate-x-1/2 sm:-top-[54px] sm:h-28 sm:w-28" />
            <h1 className="text-balance text-center text-[46px] font-medium leading-none text-rose-800 [font-family:'Grenze_Gotisch',Georgia,serif] sm:text-[62px]">{title}</h1>
            {lead && <div className="mt-2.5 text-balance text-center text-lg leading-snug sm:text-[21px]">{lead}</div>}
            {children && <div className="mt-5 sm:mt-6">{children}</div>}
          </div>
          <div className="relative -mt-[84px] flex h-[140px] items-end justify-center pb-2.5 sm:-mt-[124px] sm:h-[200px] sm:pb-5">
            <svg viewBox="0 0 680 230" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 h-full w-full">
              <path d="M0 0L300 118a90 90 0 0 0 80 0L680 0V216a14 14 0 0 1-14 14H14a14 14 0 0 1-14-14Z" fill="#e11d48" />
              <path d="M4 226L286 96a120 120 0 0 1 108 0L676 226a14 14 0 0 1-10 4H14a14 14 0 0 1-10-4Z" fill="#be123c" />
            </svg>
            {flap && <div className="relative flex flex-wrap items-center justify-center gap-x-2 text-lg text-white">{flap}</div>}
          </div>
        </div>
      </main>
    </div>
  );
}

const RING = "focus:outline-none focus-visible:ring-4 focus-visible:ring-[#f2b83c]";

export const letterButton = cn(
  "flex min-h-[54px] w-full items-center justify-center rounded-xl bg-rose-700 px-6 text-xl font-bold text-white hover:bg-rose-800 disabled:opacity-60",
  RING
);
export const letterLink = cn("inline-flex min-h-[44px] items-center rounded px-1 text-lg font-bold text-rose-800 underline underline-offset-4 hover:text-rose-950", RING);
export const flapLink = cn("inline-flex min-h-[44px] items-center rounded px-1 font-extrabold underline underline-offset-4", RING);

export function LetterField({ label, ...input }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-lg font-bold">
      {label}
      <input
        {...input}
        className={cn("mt-1 block h-[50px] w-full rounded-[10px] border-[1.5px] border-[#b08a4e] bg-[#fffaf0] px-3.5 text-lg font-medium", RING)}
      />
    </label>
  );
}
