import { useEffect, useState } from "react";
import { PAGES_CHANGED } from "@/lib/ownerPages";
import { supabase } from "@/lib/supabase";

// The owner's pages that are switched on, for the links to them.
export function useShownPages(): string[] {
  const [shown, setShown] = useState<string[]>([]);
  useEffect(() => {
    const load = () => {
      supabase.rpc("shown_pages").then(({ data }) => setShown(Array.isArray(data) ? data : []));
    };
    load();
    window.addEventListener(PAGES_CHANGED, load);
    return () => window.removeEventListener(PAGES_CHANGED, load);
  }, []);
  return shown;
}
