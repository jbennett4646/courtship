import { HEART } from "@/components/join/shared";
import type { Gesture, GestureKind } from "@/lib/courtship";
import { cn } from "@/lib/utils";

const button =
  "inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-5 text-center font-semibold focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-300 disabled:opacity-60";
export const primary = cn(button, "bg-rose-700 text-white hover:bg-rose-800");
export const quiet = cn(button, "border border-stone-400 bg-white text-stone-900 hover:bg-stone-50");

// A wax seal for a knight's pledge or request, a tied ribbon for a lady's favor.
export function Emblem({ kind, className }: { kind: GestureKind; className?: string }) {
  if (kind === "favor") {
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true" className={cn("shrink-0", className)}>
        <path d="M46 50 26 94l13-5 6 10 12-45zM54 50l20 44-13-5-6 10-12-45z" fill="#be123c" />
        <path d="M48 44C34 18 6 12 6 30s26 26 42 20zM52 44C66 18 94 12 94 30S68 56 52 50z" fill="#e11d48" />
        <path d="M44 42C34 30 20 25 18 32s14 13 26 14zM56 42c10-12 24-17 26-10S68 45 56 46z" fill="#9f1239" />
        <rect x="41" y="36" width="18" height="21" rx="6" fill="#fb7185" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={cn("shrink-0", className)}>
      <path d="M50 3c8 0 10 7 17 8s13-3 18 4 0 12 4 19 9 9 8 17-8 9-9 16 3 14-4 19-12 0-19 4-8 8-16 7-9-7-16-8-14 3-19-4 0-12-4-19S2 58 3 50s8-9 9-16-3-13 4-19 12 0 19-4 7-8 15-8Z" fill="#9f1239" />
      <circle cx="50" cy="50" r="31" fill="none" stroke="#e11d48" strokeWidth="3.5" />
      {kind === "pledge" ? (
        <path d={HEART} fill="#ffd9de" transform="translate(29 28) scale(1.75)" />
      ) : (
        <path d="M46 30h8v13h12v8H54v20h-8V51H34v-8h12z" fill="#ffd9de" />
      )}
    </svg>
  );
}

// What the sender said about why.
export function Why({ gesture, className }: { gesture: Gesture; className?: string }) {
  return (
    <div className={className}>
      {gesture.reasons.length > 0 && (
        <p className="text-stone-700">
          Drawn to: <span className="font-semibold text-stone-900">{gesture.reasons.join(", ")}</span>
        </p>
      )}
      {gesture.note && <p className="mt-1 whitespace-pre-line break-words text-stone-900">&ldquo;{gesture.note}&rdquo;</p>}
    </div>
  );
}

export function CourtingBadge({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex w-fit items-center gap-1.5 rounded-lg bg-[#4c0519] px-2.5 py-1 text-sm font-semibold text-white", className)}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5"><path d={HEART} fill="#ffd166" /></svg>
      In a courtship
    </span>
  );
}
