import { useEffect, useRef, useState } from "react";
import { toast } from "@/components/ui/use-toast";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Choices = { messages: boolean; interest: boolean };

const ROWS: { key: keyof Choices; name: string; text: string }[] = [
  { key: "messages", name: "New messages", text: "When someone has written to you." },
  { key: "interest", name: "Pledges, favors and courtships", text: "When someone shows interest, says yes, or asks to court." },
];

// Which emails we send. Saved as soon as a switch is tapped.
export function EmailChoices({ userId }: { userId: string }) {
  const [choices, setChoices] = useState<Choices | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const section = useRef<HTMLElement>(null);

  useEffect(() => {
    supabase
      .from("email_choices")
      .select("messages, interest")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) setFailed(true);
        else setChoices((data as Choices | null) ?? { messages: true, interest: true });
        // The link at the bottom of every email.
        if (window.location.hash === "#emails") section.current?.scrollIntoView({ block: "center" });
      });
  }, [userId]);

  const flip = async (key: keyof Choices) => {
    if (!choices || saving) return;
    const next = { ...choices, [key]: !choices[key] };
    setChoices(next);
    setSaving(true);
    const { error } = await supabase.from("email_choices").upsert({ user_id: userId, ...next });
    setSaving(false);
    if (error) {
      console.error("Couldn't save email choices:", error);
      setChoices(choices);
      toast({ title: "That wasn't saved", description: "Check your connection and try again.", variant: "destructive" });
    }
  };

  return (
    <section id="emails" ref={section} aria-labelledby="emails-title" className="mt-10 border-t border-stone-300 pt-5">
      <h2 id="emails-title" className="text-xl font-bold">Email me about</h2>
      {failed && <p className="mt-1.5">Your email choices couldn&apos;t load. Refresh the page to try again.</p>}
      {choices && (
        <ul className="mt-2 max-w-xl">
          {ROWS.map(({ key, name, text }) => (
            <li key={key}>
              <button
                type="button"
                role="switch"
                aria-checked={choices[key]}
                onClick={() => flip(key)}
                className="flex min-h-[46px] w-full items-center justify-between gap-4 rounded-lg py-2.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700"
              >
                <span>
                  <span className="block font-semibold">{name}</span>
                  <span className="block text-stone-700">{text}</span>
                </span>
                <span aria-hidden="true" className={cn("flex h-8 w-14 shrink-0 items-center rounded-full p-1 transition-colors", choices[key] ? "justify-end bg-rose-700" : "bg-stone-400")}>
                  <span className="h-6 w-6 rounded-full bg-white shadow" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
