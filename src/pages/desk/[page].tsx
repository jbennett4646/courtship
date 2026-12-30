import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { ChevronLeft } from "lucide-react";
import { CARD, Desk, plain, red } from "@/components/desk/Desk";
import { UnsavedChanges } from "@/components/settings/UnsavedChanges";
import { toast } from "@/components/ui/use-toast";
import type { OwnerPageContent } from "@/lib/ownerPages";
import { PAGES, paragraphs, wordsOf, type Item, type Words } from "@/lib/pageWords";
import { supabase } from "@/lib/supabase";
import { cn } from "@/lib/utils";

type Part = Item & { id: number };
type Draft = { fields: Record<string, string>; items: Part[] };
type Version = { id: number; words: any; saved_at: string };

const box = "mt-1.5 block w-full rounded-lg border border-stone-400 bg-white px-3.5 text-lg font-normal focus:border-rose-700 focus:outline-none focus:ring-2 focus:ring-rose-700";
const label = "block font-semibold";
const small = "min-h-[44px] font-semibold text-rose-700 underline underline-offset-4 disabled:text-stone-400 disabled:no-underline";
const when = (d: string) => new Date(d).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

// His own pages are stored in their own shape (see OwnerPage).
const fromOwner = (c: OwnerPageContent): Words => ({
  fields: { title: c.title, lead: c.lead, band: c.band ?? "" },
  items: c.sections.map((s) => ({ heading: s.heading, text: s.paragraphs.join("\n\n"), write: s.write })),
});
const toOwner = (w: Words) => ({
  ...w.fields,
  sections: w.items.map(({ heading, text, write }) => ({ heading, paragraphs: paragraphs(text), ...(write ? { write: true } : {}) })),
});

// Grows with its words, so nothing is hidden behind a scroll bar.
function Grow({ value, onChange, ...rest }: { value: string; onChange: (v: string) => void } & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, "onChange" | "value">) {
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (!area.current) return;
    area.current.style.height = "auto";
    area.current.style.height = `${area.current.scrollHeight + 2}px`;
  }, [value]);
  return <textarea ref={area} rows={2} value={value} onChange={(e) => onChange(e.target.value)} className={cn(box, "resize-none overflow-hidden py-3 leading-relaxed")} {...rest} />;
}

// Where the owner changes the words on one page. The database refuses everyone else.
export default function EditPage() {
  const router = useRouter();
  const name = typeof router.query.page === "string" ? router.query.page : "";
  // A new page starts fresh, with nothing left over from the last one.
  return Object.prototype.hasOwnProperty.call(PAGES, name) ? <Editor key={name} name={name} /> : <Desk tab="words" title="The words on your site" line="That page isn't here"><Link href="/desk?tab=words" className={plain}>All pages</Link></Desk>;
}

function Editor({ name }: { name: string }) {
  const page = PAGES[name];
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saved, setSaved] = useState("");
  const [versions, setVersions] = useState<Version[]>([]);
  const [problem, setProblem] = useState<"private" | "failed" | null>(null);
  const [saving, setSaving] = useState(false);
  const nextId = useRef(0);
  const start = (w: Words): Draft => ({ fields: { ...w.fields }, items: w.items.map((i) => ({ ...i, id: nextId.current++ })) });
  // What would be saved, without the ids that only this page uses.
  const wordsIn = (d: Draft): Words => ({
    fields: Object.fromEntries(page.groups.flatMap((g) => g.fields).map(({ key }) => [key, (d.fields[key] ?? "").trim()])),
    items: d.items.map(({ heading, text, write }) => ({ heading: heading.trim(), text: text.trim(), ...(write ? { write } : {}) })),
  });
  const read = (words: any): Words => (page.owner ? fromOwner(words) : wordsOf(name, words));

  const loadVersions = () => supabase.rpc("words_history", { page: name }).then(({ data }) => setVersions((data as Version[] | null) ?? []));
  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return setProblem("private");
      const history = await supabase.rpc("words_history", { page: name });
      if (history.error) return setProblem(history.error.code === "42501" ? "private" : "failed");
      setVersions(history.data as Version[]);
      const { data, error } = page.owner ? await supabase.rpc("owner_page", { page: name }) : await supabase.rpc("site_words", { page: name });
      if (error || (page.owner && !data)) {
        console.error("Couldn't load these words:", error);
        return setProblem("failed");
      }
      const first = start(read(data));
      setDraft(first);
      setSaved(JSON.stringify(wordsIn(first)));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [name]);

  const dirty = !!draft && JSON.stringify(wordsIn(draft)) !== saved;
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const put = (key: string, value: string) => setDraft((d) => d && { ...d, fields: { ...d.fields, [key]: value } });
  const putItem = (id: number, change: Partial<Part>) => setDraft((d) => d && { ...d, items: d.items.map((p) => (p.id === id ? { ...p, ...change } : p)) });
  const move = (i: number, by: number) =>
    setDraft((d) => {
      if (!d) return d;
      const items = [...d.items];
      [items[i], items[i + by]] = [items[i + by], items[i]];
      return { ...d, items };
    });
  const bringBack = (words: Words) => {
    setDraft(start(words));
    window.scrollTo(0, 0);
    toast({ title: "The old words are back", description: "Look them over, then tap Save." });
  };

  const save = async (): Promise<boolean> => {
    if (!draft || saving) return false;
    const words = wordsIn(draft);
    const refuse = (description: string) => {
      toast({ title: "Not saved yet", description, variant: "destructive" });
      return false;
    };
    const empty = page.groups.flatMap((g) => g.fields.map((f) => ({ ...f, group: g.title }))).find((f) => !f.optional && !words.fields[f.key]);
    if (empty) return refuse(`"${empty.label}"${empty.group ? ` in "${empty.group}"` : ""} is empty.`);
    if (page.items && !words.items.length) return refuse(`Keep at least one ${page.items.one}.`);
    if (words.items.some((i) => !i.heading || !i.text)) return refuse(`Every ${page.items!.one} needs both boxes filled in. Remove any you don't want.`);

    setSaving(true);
    const { error } = await supabase.rpc("save_words", { page: name, words: page.owner ? toOwner(words) : words });
    if (error) {
      setSaving(false);
      console.error("Words not saved:", error);
      toast({ title: "Your changes weren't saved", description: error.code === "P0001" ? error.message : "Check your connection and try again.", variant: "destructive" });
      return false;
    }
    let fresh = true;
    if (!page.owner) {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch("/api/refresh", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token}` },
        body: JSON.stringify({ page: name }),
      }).catch(() => null);
      fresh = !!res?.ok;
    }
    setSaving(false);
    setSaved(JSON.stringify(words));
    loadVersions();
    toast({ title: "Saved", description: fresh ? "Your page has the new words." : "Your page will have the new words in a minute or two." });
    return true;
  };

  const older = versions.slice(1); // the first is what's there now
  return (
    <Desk tab="words" title={page.name} line={page.about} hideTabs={dirty} problem={problem}>
      {!draft ? (
        <p className="py-14 text-center text-stone-600">Loading...</p>
      ) : (
        <div className="mx-auto max-w-3xl">
          <div className="-mt-2 mb-3 flex flex-wrap items-center justify-between gap-x-6">
            <Link href="/desk?tab=words" className="-ml-1.5 inline-flex min-h-[44px] items-center gap-1 font-semibold text-rose-700"><ChevronLeft className="h-5 w-5" aria-hidden="true" /> All pages</Link>
            <Link href={page.path} className={cn(small, "inline-flex items-center")}>See this page</Link>
          </div>
          {page.care && <p className="mb-4 rounded-2xl bg-[#ffe9a8] px-5 py-3.5">{page.care}</p>}
          {name === "founder" && <p className="mb-4 text-stone-700">The photo is your profile photo.</p>}

          <div className="space-y-4">
            {page.groups.map((g, n) => (
              <section key={n} className={cn(CARD, "space-y-5 p-5 sm:p-6")}>
                {g.title && <h2 className="text-xl font-bold">{g.title}</h2>}
                {g.fields.map((f) => (
                  <label key={f.key} className={label}>
                    {f.label}
                    {f.hint && <span className="block font-normal text-stone-600">{f.hint}</span>}
                    {f.long ? <Grow value={draft.fields[f.key] ?? ""} maxLength={f.max} onChange={(v) => put(f.key, v)} /> : <input value={draft.fields[f.key] ?? ""} maxLength={f.max} onChange={(e) => put(f.key, e.target.value)} className={cn(box, "h-[52px]")} />}
                  </label>
                ))}
              </section>
            ))}
          </div>

          {page.items && (
            <>
              <h2 className={cn("text-[23px] font-bold tracking-tight", page.groups.length > 0 && "mt-9")}>{page.items.title}</h2>
              <p className="mb-4 mt-1 text-stone-600">{page.items.hint}</p>
              <ol className="space-y-4">
                {draft.items.map((p, i) => (
                  <li key={p.id} className={cn(CARD, "space-y-4 p-5 sm:p-6")}>
                    <label className={label}>{page.items!.heading}<Grow rows={1} value={p.heading} maxLength={160} onChange={(heading) => putItem(p.id, { heading: heading.replace(/\n/g, " ") })} /></label>
                    <label className={label}>{page.items!.text}<Grow value={p.text} maxLength={6000} onChange={(text) => putItem(p.id, { text })} /></label>
                    {p.write && <p className="text-stone-600">Your &quot;Write to me&quot; button shows under this part.</p>}
                    <div className="flex flex-wrap gap-x-6">
                      <button type="button" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${p.heading || "this"} up`} className={small}>Move up</button>
                      <button type="button" disabled={i === draft.items.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${p.heading || "this"} down`} className={small}>Move down</button>
                      <button type="button" onClick={() => setDraft({ ...draft, items: draft.items.filter((x) => x.id !== p.id) })} aria-label={`Remove ${p.heading || "this"}`} className={small}>Remove</button>
                    </div>
                  </li>
                ))}
              </ol>
              <button type="button" onClick={() => setDraft({ ...draft, items: [...draft.items, { id: nextId.current++, heading: "", text: "" }] })} className={cn(plain, "mt-5")}>Add a {page.items.one}</button>
            </>
          )}

          {(older.length > 0 || (page.original && versions.length > 0)) && (
            <section className="mt-9">
              <h2 className="mb-3 text-[23px] font-bold tracking-tight">Earlier words</h2>
              <ul className={cn(CARD, "divide-y divide-stone-200")}>
                {older.map((v) => (
                  <li key={v.id} className="flex items-center justify-between gap-4 p-4">
                    <span>Saved {when(v.saved_at)}</span>
                    <button type="button" className={cn(plain, "shrink-0")} onClick={() => bringBack(read(v.words))}>Bring back</button>
                  </li>
                ))}
                {page.original && (
                  <li className="flex items-center justify-between gap-4 p-4">
                    <span>The original words</span>
                    <button type="button" className={cn(plain, "shrink-0")} onClick={() => bringBack(page.original!)}>Bring back</button>
                  </li>
                )}
              </ul>
            </section>
          )}
        </div>
      )}

      <UnsavedChanges what="the words on this page" dirty={dirty} saving={saving} onSave={save} />
      {dirty && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-300 bg-white px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(28,25,23,.12)]">
          <div className="mx-auto flex max-w-3xl items-center gap-3">
            <p className="mr-auto font-semibold">Not saved yet</p>
            <button type="button" disabled={saving} onClick={() => setDraft(start(JSON.parse(saved)))} className={plain}>Undo</button>
            <button type="button" disabled={saving} onClick={save} className={red}>{saving ? "Saving..." : "Save"}</button>
          </div>
        </div>
      )}
    </Desk>
  );
}
