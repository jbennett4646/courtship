import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

type Standing = { state: "good" | "paused" | "banned"; warning: string | null };

// Whether the signed-in member has been warned, paused or banned. Null when
// there's nothing to say, which is nearly always.
export function useStanding() {
  const [standing, setStanding] = useState<Standing | null>(null);

  const load = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setStanding(null);
      return;
    }
    const { data, error } = await supabase.rpc("my_standing");
    if (!error) setStanding((data as Standing | null) ?? null);
  }, []);

  useEffect(() => {
    load();
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      // Not inside the callback itself: Supabase holds a lock while it runs.
      if (event === "SIGNED_IN" || event === "SIGNED_OUT") setTimeout(load, 0);
    });
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      subscription.unsubscribe();
    };
  }, [load]);

  return { standing, reload: load };
}
