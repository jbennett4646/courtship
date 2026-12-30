import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { supabase } from "@/lib/supabase";

// The way to the owner's desk, at the top of his Settings. Nobody else gets it.
export function DeskLink() {
  const [waiting, setWaiting] = useState<number | null>(null);
  useEffect(() => {
    supabase.rpc("desk_count").then(({ data }) => typeof data === "number" && setWaiting(data));
  }, []);
  if (waiting === null) return null;
  return (
    <Link href="/desk" className="mb-6 flex min-h-[72px] items-center justify-between gap-4 rounded-2xl bg-[#4c0519] px-5 py-3.5 text-white hover:bg-[#5f0a22] focus:outline-none focus-visible:ring-4 focus-visible:ring-rose-300">
      <span>
        <span className="block text-lg font-bold">Open your owner desk</span>
        <span className="block text-[#ffe4e8]">{waiting === 0 ? "Nothing needs you right now" : waiting === 1 ? "1 thing needs you" : `${waiting} things need you`}</span>
      </span>
      <ChevronRight className="h-6 w-6 shrink-0" aria-hidden="true" />
    </Link>
  );
}
