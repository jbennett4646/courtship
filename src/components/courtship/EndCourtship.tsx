import { useEffect, useState } from "react";
import { useCourtship } from "@/hooks/useCourtship";
import { courtingWith, dayText, titled } from "@/lib/courtship";
import { supabase } from "@/lib/supabase";
import { ConfirmDialog } from "./ConfirmDialog";
import { quiet } from "./parts";

// In Settings, and only while in a courtship.
export function EndCourtship() {
  const { active, partnerId, busy, actions } = useCourtship();
  const [partner, setPartner] = useState<any>(null);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    setPartner(null);
    if (!partnerId) return;
    let stale = false;
    supabase
      .from("profiles")
      .select("id, type, first_name, last_name")
      .eq("id", partnerId)
      .maybeSingle()
      .then(({ data }) => {
        if (!stale) setPartner(data);
      });
    return () => {
      stale = true;
    };
  }, [partnerId]);

  if (!active || !partner) return null;
  return (
    <section className="mt-10 border-t border-stone-300 pt-5">
      <h2 className="text-xl font-bold">Your courtship</h2>
      <p className="mt-1.5">
        You have been in a courtship with {courtingWith(partner)} since {dayText(active.began_at)}.
      </p>
      <button type="button" onClick={() => setAsking(true)} className={`${quiet} mt-3 !rounded-lg`}>End this courtship</button>
      <ConfirmDialog
        open={asking}
        title="End this courtship?"
        text={`${titled(partner)} will see that it has ended. Your messages stay, and you can both send and receive pledges and favors again.`}
        yes="End courtship"
        no="Keep courting"
        busy={busy}
        onClose={() => setAsking(false)}
        onYes={async () => {
          await actions.endCourtship(partner.id);
          setAsking(false);
        }}
      />
    </section>
  );
}
