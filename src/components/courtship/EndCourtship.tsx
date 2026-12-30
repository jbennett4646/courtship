import { useEffect, useState } from "react";
import { useCourtship } from "@/hooks/useCourtship";
import { courtingWith, dayText, titled } from "@/lib/courtship";
import { supabase } from "@/lib/supabase";
import { ConfirmDialog } from "./ConfirmDialog";
import { quiet } from "./parts";

// In Settings, and only while in a courtship.
export function EndCourtship() {
  const { active, partnerId, busy, actions } = useCourtship();
  // Undefined while loading, null if their profile is hidden or gone.
  const [partner, setPartner] = useState<any>(undefined);
  const [asking, setAsking] = useState(false);

  useEffect(() => {
    setPartner(undefined);
    if (!partnerId) return;
    let stale = false;
    supabase
      .from("profiles")
      .select("id, type, first_name, last_name")
      .eq("id", partnerId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!stale && !error) setPartner(data);
      });
    return () => {
      stale = true;
    };
  }, [partnerId]);

  if (!active || !partnerId || partner === undefined) return null;
  return (
    <section className="mt-10 border-t border-stone-300 pt-5">
      <h2 className="text-xl font-bold">Your courtship</h2>
      <p className="mt-1.5">
        You have been in a courtship{partner && ` with ${courtingWith(partner)}`} since {dayText(active.began_at)}.{!partner && " The other person isn't on Courtingly right now."}
      </p>
      <button type="button" onClick={() => setAsking(true)} className={`${quiet} mt-3 !rounded-lg`}>End this courtship</button>
      <ConfirmDialog
        open={asking}
        title="End this courtship?"
        text={`${partner ? titled(partner) : "The other person"} will see that it has ended. Your messages stay. You'll both show in Browse again, your other conversations will open again, and you can send and receive pledges and favors.`}
        yes="End courtship"
        no="Keep courting"
        busy={busy}
        onClose={() => setAsking(false)}
        onYes={async () => {
          await actions.endCourtship(partnerId);
          setAsking(false);
        }}
      />
    </section>
  );
}
