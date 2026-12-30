import { useEffect, useState } from "react";
import Link from "next/link";
import { quiet } from "@/components/courtship/parts";
import { supabase } from "@/lib/supabase";

const count = (n: number, one: string, many: string) => (n === 0 ? "Nothing is waiting for you." : n === 1 ? `1 ${one} is waiting for you.` : `${n} ${many} are waiting for you.`);

// Only the owner sees these: the ways to reports and Marriage Ledger requests.
export function ReviewLink() {
  const [open, setOpen] = useState<{ reports: number | null; ledger: number | null }>({ reports: null, ledger: null });
  useEffect(() => {
    const load = (key: "reports" | "ledger", fn: string) =>
      supabase.rpc(fn).then(({ data }) => typeof data === "number" && setOpen((o) => ({ ...o, [key]: data })));
    load("reports", "admin_open_reports");
    load("ledger", "admin_open_ledger");
  }, []);
  return (
    <>
      {open.ledger !== null && (
        <section className="mt-10 border-t border-stone-300 pt-5">
          <h2 className="text-xl font-bold">Marriage Ledger</h2>
          <p className="mt-1.5">{count(open.ledger, "request", "requests")} Only you can see this.</p>
          <Link href="/ledger-requests" className={`${quiet} mt-3 !rounded-lg`}>See requests</Link>
        </section>
      )}
      {open.reports !== null && (
        <section className="mt-10 border-t border-stone-300 pt-5">
          <h2 className="text-xl font-bold">Reports</h2>
          <p className="mt-1.5">{count(open.reports, "report", "reports")} Only you can see this.</p>
          <Link href="/review" className={`${quiet} mt-3 !rounded-lg`}>Review reports</Link>
        </section>
      )}
    </>
  );
}
