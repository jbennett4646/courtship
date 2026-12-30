import { useEffect, useState } from "react";
import Link from "next/link";
import { quiet } from "@/components/courtship/parts";
import { supabase } from "@/lib/supabase";

// Only the owner sees this: the way to the reports page.
export function ReviewLink() {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    supabase.rpc("admin_open_reports").then(({ data }) => setOpen(typeof data === "number" ? data : null));
  }, []);
  if (open === null) return null;
  return (
    <section className="mt-10 border-t border-stone-300 pt-5">
      <h2 className="text-xl font-bold">Reports</h2>
      <p className="mt-1.5">{open === 0 ? "Nothing is waiting for you." : open === 1 ? "1 report is waiting for you." : `${open} reports are waiting for you.`} Only you can see this.</p>
      <Link href="/review" className={`${quiet} mt-3 !rounded-lg`}>Review reports</Link>
    </section>
  );
}
