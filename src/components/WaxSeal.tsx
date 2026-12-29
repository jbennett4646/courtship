import { HEART } from "@/components/join/shared";
import { cn } from "@/lib/utils";

const WAX = "M50 3c8 0 10 7 17 8s13-3 18 4 0 12 4 19 9 9 8 17-8 9-9 16 3 14-4 19-12 0-19 4-8 8-16 7-9-7-16-8-14 3-19-4 0-12-4-19S2 58 3 50s8-9 9-16-3-13 4-19 12 0 19-4 7-8 15-8Z";

// How many new things are waiting, stamped in wax.
export function SealCount({ count, className }: { count: number; className?: string }) {
  const text = count > 9 ? "9+" : String(count);
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={`${count} new`} className={cn("h-6 w-6", className)}>
      <path d={WAX} fill="#9f1239" />
      <text x="50" y={text.length > 1 ? 68 : 73} textAnchor="middle" fontSize={text.length > 1 ? 50 : 64} fontWeight="700" fill="#fff">{text}</text>
    </svg>
  );
}

export function WaxSeal({ mark, className }: { mark: "heart" | "check" | "alert"; className?: string }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" className={cn("shrink-0", className)}>
      <path d={WAX} fill="#9f1239" />
      <circle cx="50" cy="50" r="31" fill="none" stroke="#e11d48" strokeWidth="3.5" />
      {mark === "heart" ? (
        <path d={HEART} fill="#ffd9de" transform="translate(29 28) scale(1.75)" />
      ) : (
        <path d={mark === "check" ? "M34 51l12 12 22-26" : "M50 32v22M50 67v1"} fill="none" stroke="#ffd9de" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}
