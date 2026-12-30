import { useEffect, useState } from "react";
import { PAGES_CHANGED } from "@/lib/ownerPages";
import { supabase } from "@/lib/supabase";

// The owner's line at the top of every page, while he has it on.
export function Announcement() {
  const [text, setText] = useState("");
  useEffect(() => {
    const load = () => {
      supabase.rpc("site_settings").then(({ data }) => setText((data as any)?.announcement ?? ""));
    };
    load();
    window.addEventListener(PAGES_CHANGED, load);
    return () => window.removeEventListener(PAGES_CHANGED, load);
  }, []);
  if (!text) return null;
  return <p role="status" className="order-first break-words bg-[#ffe9a8] px-4 py-3 text-center font-medium text-[#2a1016] print:hidden">{text}</p>;
}
