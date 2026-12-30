import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "@/components/ui/use-toast";
import { PAGES_CHANGED } from "@/lib/ownerPages";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

function Switch({ name, text, on, onFlip }: { name: string; text: string; on: boolean; onFlip: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onFlip}
      className="flex min-h-[46px] w-full items-center justify-between gap-4 rounded-lg py-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700"
    >
      <span>
        <span className="block font-semibold">{name}</span>
        <span className="block text-stone-700">{text}</span>
      </span>
      <span aria-hidden="true" className={cn("flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors", on ? "justify-end bg-rose-700" : "bg-stone-400")}>
        <span className="h-6 w-6 rounded-full bg-white shadow" />
      </span>
    </button>
  );
}

const link = "inline-flex min-h-[44px] items-center font-semibold text-rose-700 underline underline-offset-4";

// Only on the founder's Settings. Each switch saves as soon as it is tapped.
export function FounderSettings({ userId, startHidden }: { userId: string; startHidden: boolean }) {
  const [hidden, setHidden] = useState(startHidden);
  const [shown, setShown] = useState<boolean | null>(null); // null until loaded
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    supabase.rpc("owner_page", { page: "founder" }).then(({ data }) => setShown(data ? !!(data as any).shown : null));
  }, []);

  const flip = async (value: boolean, set: (v: boolean) => void, save: (v: boolean) => PromiseLike<{ error: any }>) => {
    if (saving) return;
    set(!value);
    setSaving(true);
    const { error } = await save(!value);
    setSaving(false);
    if (error) {
      console.error("Couldn't save a founder setting:", error);
      set(value);
      toast({ title: "That wasn't saved", description: "Check your connection and try again.", variant: "destructive" });
    } else {
      window.dispatchEvent(new Event(PAGES_CHANGED));
    }
  };

  return (
    <section aria-labelledby="founder-title" className="mt-10 border-t border-stone-300 pt-5">
      <h2 id="founder-title" className="text-xl font-bold">You as the founder</h2>
      <div className="mt-2 max-w-xl">
        <Switch
          name="Hide me"
          text={hidden ? "Members can't see you on Courtingly." : "Members can see you at the top of Browse."}
          on={hidden}
          onFlip={() => flip(hidden, setHidden, (v) => supabase.from("profiles").update({ hidden: v }).eq("id", userId).select("id").single())}
        />
        {shown !== null && (
          <Switch
            name="Show my founder page"
            text={shown ? "Anyone can open it, even without signing in. There's a link at the bottom of the site." : "Only you can open it."}
            on={shown}
            onFlip={() => flip(shown, setShown, (v) => supabase.rpc("show_page", { page: "founder", show: v }))}
          />
        )}
      </div>
      <div className="mt-1 flex flex-wrap gap-x-6">
        <Link href="/founder" className={link}>See my founder page</Link>
        <Link href="/draft/family-gift" className={link}>See the family gift draft</Link>
      </div>
    </section>
  );
}
