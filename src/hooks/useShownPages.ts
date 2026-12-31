import { useEffect, useState } from "react";
import { PAGES_CHANGED } from "@/lib/ownerPages";
import { supabase } from "@/lib/supabase";

// The owner's pages that are switched on, for the links to them.
export function useShownPages(): string[] {
  const [shown, setShown] = useState<string[]>([]);
  useEffect(() => {
    const load = () => {
      supabase.rpc("shown_pages").then(({ data }) => {
        const pages: string[] = Array.isArray(data) ? data : [];
        // Test site only, removed before the real site: show the Give links while giving is off.
        setShown(location.hostname.endsWith(".vercel.app") ? Array.from(new Set([...pages, "give"])) : pages);
      });
    };
    load();
    window.addEventListener(PAGES_CHANGED, load);
    return () => window.removeEventListener(PAGES_CHANGED, load);
  }, []);
  return shown;
}
