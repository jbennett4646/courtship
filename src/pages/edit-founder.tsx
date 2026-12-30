import { useEffect, useRef, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import Header from "@/components/Header";
import { primary, quiet } from "@/components/courtship/parts";
import { UnsavedChanges } from "@/components/settings/UnsavedChanges";
import { toast } from "@/components/ui/use-toast";
import type { OwnerPageContent } from "@/lib/ownerPages";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Part = { id: number; heading: string; text: string; write?: boolean }; // write: ends with the "Write to me" button
type Story = { title: string; lead: string; band: string; parts: Part[] };

const box = "mt-1.5 block w-full rounded-lg border border-stone-400 bg-white px-3.5 text-lg font-normal focus:border-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-700";
const label = "block font-semibold";
const small = "min-h-[44px] font-semibold text-rose-700 underline underline-offset-4 disabled:text-stone-400 disabled:no-underline";

// Grows with its words, so nothing is hidden behind a scroll bar.
function Words({ value, onChange, ...rest }: { value: string; onChange: (v: string) => void } & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "value">) {
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!area.current) return;
    area.current.style.height = "auto";
    area.current.style.height = `${area.current.scrollHeight + 2}px`;
  }, [value]);
  return <textarea ref={area} rows={2} value={value} onChange={(e) => onChange(e.target.value)} className={cn(box, "resize-none overflow-hidden py-3 leading-relaxed")} {...rest} />;
}

// Where the founder changes the words on his page. The database refuses everyone else.
export default function EditFounder() {
  const [story, setStory] = useState<Story | null>(null);
  const [saved, setSaved] = useState("");
  const [shown, setShown] = useState(false);
  const [problem, setProblem] = useState<"private" | "failed" | null>(null);
  const [saving, setSaving] = useState(false);
  const nextId = useRef(0);

  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      // Answers with a number for the owner, and nothing for anyone else.
      const owner = session ? await supabase.rpc("admin_open_reports") : null;
      if (typeof owner?.data !== "number") return setProblem(owner?.error ? "failed" : "private");
      const { data, error } = await supabase.rpc("owner_page", { page: "founder" });
      if (error || !data) {
        console.error("Couldn't load the founder page:", error);
        return setProblem("failed");
      }
      const page = data as OwnerPageContent;
      const start = {
        title: page.title,
        lead: page.lead,
        band: page.band ?? "",
        parts: page.sections.map((s) => ({ id: nextId.current++, heading: s.heading, text: s.paragraphs.join("\n\n"), write: s.write })),
      };
      setStory(start);
      setSaved(JSON.stringify(start));
      setShown(page.shown);
    })();
  }, []);

  const dirty = !!story && JSON.stringify(story) !== saved;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const put = (change: Partial<Story>) => setStory((s) => s && { ...s, ...change });
  const putPart = (id: number, change: Partial<Part>) => setStory((s) => s && { ...s, parts: s.parts.map((p) => (p.id === id ? { ...p, ...change } : p)) });
  const move = (i: number, by: number) =>
    setStory((s) => {
      if (!s) return s;
      const parts = [...s.parts];
      [parts[i], parts[i + by]] = [parts[i + by], parts[i]];
      return { ...s, parts };
    });

  const save = async (): Promise<boolean> => {
    if (!story || saving) return false;
    const refuse = (description: string) => {
      toast({ title: "Not saved yet", description, variant: "destructive" });
      return false;
    };
    if (!story.title.trim() || !story.lead.trim()) return refuse("Your page needs a greeting and an introduction.");
    if (story.parts.some((p) => !p.heading.trim() || !p.text.trim())) return refuse("Every part needs a heading and some words. Remove any you don't want.");
    setSaving(true);
    const { error } = await supabase.rpc("save_founder_page", {
      title: story.title,
      lead: story.lead,
      band: story.band,
      sections: story.parts.map(({ heading, text, write }) => ({
        heading: heading.trim(),
        paragraphs: text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean),
        ...(write ? { write: true } : {}),
      })),
    });
    setSaving(false);
    if (error) {
      console.error("Founder page not saved:", error);
      toast({ title: "Your changes weren't saved", description: error.code === "P0001" ? error.message : "Check your connection and try again.", variant: "destructive" });
      return false;
    }
    setSaved(JSON.stringify(story));
    toast({ title: "Saved", description: shown ? "Your founder page is updated for everyone." : "Your founder page is updated. Only you can see it for now." });
    return true;
  };

  return (
    <>
      <Head>
        <title>Edit your story | Courtingly</title>
        <meta name="robots" content="noindex" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>
      <div className="flex flex-1 flex-col bg-stone-100 text-stone-900">
        <div className="bg-white"><Header /></div>
        <main className={cn("mx-auto w-full max-w-3xl flex-1 px-4 pt-6 sm:px-6 sm:pt-9", dirty ? "pb-32" : "pb-14")}>
          {problem === "private" ? (
            <div className="py-16 text-center">
              <p>This page is only for the owner of Courtingly. If that&apos;s you, sign in with your owner account.</p>
              <Link href="/auth" className={cn(primary, "mt-5")}>Sign in</Link>
            </div>
          ) : problem === "failed" ? (
            <p className="py-16 text-center">Your story couldn&apos;t load. Check your connection and refresh.</p>
          ) : !story ? (
            <p className="py-16 text-center text-stone-600">Loading...</p>
          ) : (
            <>
              <Link href="/settings" className="-ml-1.5 inline-flex min-h-[44px] items-center gap-1 font-semibold text-rose-700">
                <ChevronLeft className="h-5 w-5" aria-hidden="true" /> Settings
              </Link>
              <h1 className="text-3xl font-bold tracking-tight">Edit your story</h1>
              <p className="mt-1.5 text-stone-700">
                {shown ? "Everyone can see your founder page, so changes show as soon as you save." : "Only you can see your founder page for now."} The photo is your profile photo.
              </p>

              <div className="mt-6 space-y-5 rounded-2xl bg-white p-5 shadow-md shadow-stone-900/10 sm:p-6">
                <label className={label}>Greeting<input value={story.title} maxLength={80} onChange={(e) => put({ title: e.target.value })} className={cn(box, "h-[52px]")} /></label>
                <label className={label}>Introduction<Words value={story.lead} maxLength={1000} onChange={(lead) => put({ lead })} /></label>
                <label className={label}>
                  Line in the red band
                  <span className="block font-normal text-stone-700">Leave it empty to hide the band.</span>
                  <Words value={story.band} maxLength={200} onChange={(band) => put({ band })} />
                </label>
              </div>

              <h2 className="mt-9 text-xl font-bold">Parts of your story</h2>
              <p className="mt-1 text-stone-700">Leave an empty line to start a new paragraph.</p>
              <ol className="mt-4 space-y-4">
                {story.parts.map((p, i) => (
                  <li key={p.id} className="space-y-4 rounded-2xl bg-white p-5 shadow-md shadow-stone-900/10 sm:p-6">
                    <label className={label}>Heading<input value={p.heading} maxLength={80} onChange={(e) => putPart(p.id, { heading: e.target.value })} className={cn(box, "h-[52px]")} /></label>
                    <label className={label}>Words<Words value={p.text} maxLength={6000} onChange={(text) => putPart(p.id, { text })} /></label>
                    {p.write && <p className="text-stone-700">Your &quot;Write to me&quot; button shows under this part.</p>}
                    <div className="flex flex-wrap gap-x-6">
                      <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${p.heading || "this part"} up`} className={small}>Move up</button>
                      <button type="button" disabled={i === story.parts.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${p.heading || "this part"} down`} className={small}>Move down</button>
                      <button type="button" onClick={() => put({ parts: story.parts.filter((x) => x.id !== p.id) })} aria-label={`Remove ${p.heading || "this part"}`} className={small}>Remove</button>
                    </div>
                  </li>
                ))}
              </ol>
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2">
                <button type="button" onClick={() => put({ parts: [...story.parts, { id: nextId.current++, heading: "", text: "" }] })} className={quiet}>Add a part</button>
                <Link href="/founder" className={cn(small, "inline-flex items-center")}>See my founder page</Link>
              </div>
            </>
          )}
        </main>
      </div>

      <UnsavedChanges what="your story" dirty={dirty} saving={saving} onSave={save} />
      {dirty && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-300 bg-white px-4 py-3 shadow-[0_-6px_20px_rgba(28,25,23,.12)]">
          <div className="mx-auto flex max-w-3xl items-center justify-end gap-3 sm:px-2">
            <button type="button" disabled={saving} onClick={() => setStory(JSON.parse(saved))} className={quiet}>Undo changes</button>
            <button type="button" disabled={saving} onClick={save} className={primary}>{saving ? "Saving..." : "Save"}</button>
          </div>
        </div>
      )}
    </>
  );
}
