import { useEffect } from "react";
import { supabase } from "@/lib/supabase";

// Counts one visit a day from each browser, on the real site only, for the
// owner's desk. Nothing about the visitor is sent or kept.
export function Visit() {
  useEffect(() => {
    if (!/(^|\.)courtingly\.love$/.test(window.location.hostname) || navigator.webdriver) return;
    const today = new Date().toDateString();
    try {
      if (localStorage.getItem("courtingly-visit") === today) return;
      localStorage.setItem("courtingly-visit", today);
    } catch {
      return; // a browser that can't remember would be counted on every page
    }
    supabase.rpc("count_visit").then(({ error }) => error && console.error("Visit not counted:", error));
  }, []);
  return null;
}
