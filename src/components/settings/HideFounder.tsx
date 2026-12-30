import { useState } from "react";
import { toast } from "@/components/ui/use-toast";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

// Only on the founder's Settings. Saved as soon as the switch is tapped.
export function HideFounder({ userId, start }: { userId: string; start: boolean }) {
  const [hidden, setHidden] = useState(start);
  const [saving, setSaving] = useState(false);

  const flip = async () => {
    if (saving) return;
    setHidden(!hidden);
    setSaving(true);
    const { error } = await supabase.from("profiles").update({ hidden: !hidden }).eq("id", userId).select("id").single();
    setSaving(false);
    if (error) {
      console.error("Couldn't hide or show the founder:", error);
      setHidden(hidden);
      toast({ title: "That wasn't saved", description: "Check your connection and try again.", variant: "destructive" });
    }
  };

  return (
    <section aria-labelledby="hide-title" className="mt-10 border-t border-stone-300 pt-5">
      <h2 id="hide-title" className="text-xl font-bold">Your founder profile</h2>
      <button
        type="button"
        role="switch"
        aria-checked={hidden}
        onClick={flip}
        className="mt-2 flex min-h-[46px] w-full max-w-xl items-center justify-between gap-4 rounded-lg py-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700"
      >
        <span>
          <span className="block font-semibold">Hide me</span>
          <span className="block text-stone-700">{hidden ? "Members can't see you on Courtingly." : "Members can see you at the top of Browse."}</span>
        </span>
        <span aria-hidden="true" className={cn("flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors", hidden ? "justify-end bg-rose-700" : "bg-stone-400")}>
          <span className="h-6 w-6 rounded-full bg-white shadow" />
        </span>
      </button>
    </section>
  );
}
