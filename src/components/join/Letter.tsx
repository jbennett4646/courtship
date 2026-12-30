import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import { EYE_COLORS, HAIR_COLORS, answersFor, type SignUp } from "@/lib/signUp";
import { HEIGHT_OPTIONS } from "@/lib/profileFilters";
import { cn } from "@/lib/utils";
import { Envelope, LadyPortrait } from "./art";
import { BackButton, Fonts, HEART, PhotoFrame } from "./shared";

// Ladies join by filling in the blanks of a letter to a future husband.

type Choice = { value: string; words: string }; // stored answer, and how the letter says it
type Blank = { ask: string; hint: string; choices?: Choice[]; field?: string; index?: number; numeric?: boolean };

const lower = (value: string) => ({ value, words: value.toLowerCase().replace("bible", "Bible") });
const as = (words: Record<string, string>) => Object.entries(words).map(([value, w]) => ({ value, words: w }));
const list = (key: string, words: (v: string) => Choice = (v) => ({ value: v, words: v })) => answersFor("lady", key).map(words);

const interest = (index: number, ask: string, hint: string): Blank => ({ ask, hint, field: "interests", index, choices: list("interests", lower) });

const BLANKS: Record<string, Blank> = {
  first_name: { ask: "What is your first name?", hint: "first name" },
  last_name: { ask: "What is your last name?", hint: "last name" },
  age: { ask: "How old are you?", hint: "age", numeric: true },
  location: { ask: "Where do you live?", hint: "City, State" },
  church: { ask: "What is your church called?", hint: "church name" },
  denomination: { ask: "What is your denomination?", hint: "denomination", choices: list("denomination") },
  baptized: { ask: "Have you been baptized?", hint: "have or have not", choices: as({ "I have been baptized": "have", "I have not been baptized": "have not" }) },
  height: { ask: "How tall are you?", hint: "height", choices: HEIGHT_OPTIONS.map((h) => ({ value: h, words: h.replace(/^(Below|Above)/, (w) => w.toLowerCase()) })) },
  hair_color: { ask: "What color is your hair?", hint: "color", choices: list("hair_color", lower) },
  eye_color: { ask: "What color are your eyes?", hint: "color", choices: list("eye_color", lower) },
  race: { ask: "What is your race?", hint: "race", choices: list("race") },
  interest0: interest(0, "Something you love", "something"),
  interest1: interest(1, "Something else you love", "something"),
  interest2: interest(2, "And one more", "one more"),
  pets: { ask: "Who else is at home?", hint: "pets", choices: as({ "I have dogs": "my dogs", "I have cats": "my cats", "I have dogs and cats": "my dogs and cats", "I don't have pets": "no pets" }) },
  family_goals: {
    ask: "How big a family do you hope for?",
    hint: "family size",
    choices: as({ "Large family (4+ children)": "4 or more children", "Medium family (2-3 children)": "2 or 3 children", "Small family (1-2 children)": "1 or 2 children", "Open to God's plan": "all the children God plans" }),
  },
};

const PAGES: { greeting: string; words: string[]; needs: string[] }[] = [
  {
    greeting: "To my future husband,",
    words: ["My name is ", "#first_name", " ", "#last_name", ". I am ", "#age", " years old, and I live in ", "#location", ". On Sundays you will find me at ", "#church", ". I am ", "#denomination", ", and I ", "#baptized", " been baptized."],
    needs: ["first_name", "last_name", "age", "location", "church", "denomination"],
  },
  {
    greeting: "How you will know me,",
    words: ["I am ", "#height", " tall, with ", "#hair_color", " hair and ", "#eye_color", " eyes. My race is ", "#race", "."],
    needs: ["height", "hair_color", "eye_color", "race"],
  },
  { greeting: "My days and my hopes,", words: ["I love ", "#interest0", ", ", "#interest1", " and ", "#interest2", ". At home I have ", "#pets", ", and one day I hope for ", "#family_goals", "."], needs: [] },
  { greeting: "And here I am,", words: ["I am sending a photo too, so you can put a face to these words."], needs: [] },
];

export function Letter({ signUp }: { signUp: SignUp }) {
  const router = useRouter();
  const { answers, set, check, join, saving, joined, problem, setProblem } = signUp;
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<string | null>(null);
  const top = useRef<HTMLHeadingElement>(null);
  const last = page === PAGES.length - 1;

  const valueOf = (key: string): string => {
    const { field, index } = BLANKS[key];
    return (field ? answers[field]?.[index!] : answers[key]) ?? "";
  };
  const wordsFor = (key: string): string => {
    const v = valueOf(key);
    return BLANKS[key].choices?.find((c) => c.value === v)?.words ?? String(v);
  };
  const blanks = PAGES[page].words.filter((w) => w[0] === "#").map((w) => w.slice(1));
  const nextEmpty = blanks.find((k) => !valueOf(k)) ?? null;
  const active = open ?? nextEmpty; // on wide screens the choices are always in view

  const fill = (key: string, value: string) => {
    const { field, index } = BLANKS[key];
    if (field) {
      // Kept as a plain list, so filling the third blank first still saves.
      const picked = [0, 1, 2].map((i) => (i === index ? value : answers[field]?.[i] ?? ""));
      set(field, picked.filter(Boolean));
    } else set(key, value);
    setOpen(null);
  };

  const turn = (to: number) => {
    setPage(to);
    setOpen(null);
    setProblem(null);
    window.scrollTo(0, 0);
    top.current?.focus();
  };

  const next = () => {
    const missing = check(PAGES[page].needs);
    if (missing) {
      setProblem(missing);
      return;
    }
    if (last) join();
    else turn(page + 1);
  };

  if (joined) return <Sealed name={answers.first_name} onEnter={() => router.push("/profiles")} onMore={() => router.push("/settings")} />;

  const picker = (id: "panel" | "sheet") =>
    active && <Picker key={`${id}-${active}`} blank={BLANKS[active]} value={valueOf(active)} taken={BLANKS[active].field ? answers[BLANKS[active].field!] ?? [] : []} onPick={(v) => fill(active, v)} focus={id === "sheet"} />;

  return (
    <main className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-[#ffd9de] text-stone-800 [font-family:Figtree,system-ui,sans-serif]">
      <Fonts families="family=Figtree:wght@400;500;600;700&family=Kalam:wght@400" />
      <header className="flex h-20 shrink-0 items-center justify-between px-2 lg:h-24 lg:px-8">
        <BackButton onClick={() => (page ? turn(page - 1) : router.push("/join"))} label={page ? "Previous page" : "Back to who is joining"} />
        <div className="flex flex-col items-center gap-1.5 lg:flex-row lg:gap-7">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Courtingly" className="h-6 lg:h-10" />
          <div role="img" aria-label={`Page ${page + 1} of ${PAGES.length}`} className="flex items-center">
            {PAGES.map((_, i) => (
              <span key={i} className="flex items-center">
                {i > 0 && <span className={cn("h-1 w-6", i <= page ? "bg-rose-600" : "bg-[#f3a6b2]")} />}
                <svg viewBox="0 0 24 24" className="h-7 w-7" fill={i <= page ? "#e11d48" : "#fff"} stroke="#be123c" strokeWidth="1.8" aria-hidden="true">
                  <path d={HEART} />
                </svg>
              </span>
            ))}
          </div>
        </div>
        <span className="w-12 whitespace-nowrap text-right text-[15px] font-semibold lg:text-lg">
          {page + 1} of {PAGES.length}
        </span>
      </header>

      <div className="mx-auto flex w-full max-w-[1130px] flex-1 px-[18px] lg:gap-14 lg:px-8">
        <div className="w-full bg-white px-[22px] pb-[150px] pt-6 shadow-xl shadow-rose-900/10 lg:w-[62%] lg:px-12 lg:pb-[170px] lg:pt-10">
          <h1 ref={top} tabIndex={-1} className="mb-3 text-[27px] leading-tight text-rose-700 outline-none [font-family:Kalam,cursive] lg:text-[38px]">
            {PAGES[page].greeting}
          </h1>
          <p className="text-[22px] font-medium leading-[48px] lg:text-[29px] lg:leading-[62px]">
            {PAGES[page].words.map((word, i, all) => {
              if (word[0] !== "#") return <span key={i}>{i > 0 && /^[.,]/.test(word) ? word.slice(1) : word}</span>;
              const key = word.slice(1);
              const words = wordsFor(key);
              const after = all[i + 1]?.match(/^[.,]/)?.[0]; // stays beside its blank
              return (
                <span key={i} className="whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setOpen(key)}
                    aria-label={`${BLANKS[key].ask} ${words}`.trim()}
                    className={cn(
                      "inline-block max-w-full overflow-hidden text-ellipsis rounded-t-md border-b-[2.5px] px-2 pt-1 align-middle leading-8 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 lg:leading-[38px]",
                      words
                        ? "border-rose-300 text-[25px] text-rose-700 [font-family:Kalam,cursive] lg:text-[32px]"
                        : "border-dashed border-rose-700 bg-rose-50 text-lg text-[#7f1d3a] lg:text-[21px]",
                      key === active && !words && "lg:bg-[#ffc9d1]"
                    )}
                  >
                    {words || BLANKS[key].hint}
                  </button>
                  {after}
                </span>
              );
            })}
          </p>
          {page === 1 && (
            <div className="mx-auto mt-4 h-[180px] w-[150px] overflow-hidden rounded-[50%] border-[6px] border-rose-700 bg-[#f9b4bf] lg:h-[216px] lg:w-[180px]">
              <LadyPortrait className="h-full w-full" hairColor={HAIR_COLORS[answers.hair_color] ?? "#ffe4e6"} eyeColor={EYE_COLORS[answers.eye_color] ?? "#d6b8bd"} />
            </div>
          )}
          {last && (
            <div className="mt-5 text-rose-800">
              <PhotoFrame value={answers.profile_image} onChange={(url) => set("profile_image", url)} className="h-[236px] w-[200px] rotate-3 border-[10px] border-b-[44px] border-white bg-rose-100 shadow-xl lg:h-[300px] lg:w-[260px]">
                <span className="text-lg font-bold">Add a photo</span>
              </PhotoFrame>
            </div>
          )}
        </div>

        <section aria-label="Your answer" className="hidden flex-1 pb-60 pt-10 lg:block">
          {picker("panel") || (
            <p className="text-[28px] font-bold leading-tight text-[#4c0519]">
              {!last ? "That page is finished. Tap the seal to carry on." : answers.profile_image ? "Your letter is finished. Tap the seal to close it." : "Add a photo, or do it later."}
            </p>
          )}
        </section>
      </div>

      <div className="relative -mt-[128px] h-[196px] shrink-0 lg:-mt-[150px] lg:h-[220px]">
        <svg viewBox="0 0 390 196" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden="true">
          <path d="M0 0L195 104L390 0V196H0Z" fill="#e11d48" />
          <path d="M0 196L195 74L390 196Z" fill="#f43f5e" />
        </svg>
        <button
          type="button"
          onClick={next}
          disabled={saving}
          className="absolute bottom-3 left-1/2 flex -translate-x-1/2 flex-col items-center gap-1.5 whitespace-nowrap text-[17px] font-bold text-[#4c0519] focus:outline-none [&:focus-visible>span]:ring-4 [&:focus-visible>span]:ring-stone-900"
        >
          <span className="flex h-[92px] w-[92px] items-center justify-center rounded-full border-[5px] border-rose-700 bg-rose-800 shadow-lg">
            <svg viewBox="0 0 24 24" className={cn("h-11 w-11", saving && "animate-pulse")} fill="#ffd9de" aria-hidden="true">
              <path d={HEART} />
            </svg>
          </span>
          {saving ? "Sealing..." : last ? "Seal my letter" : "Next page"}
        </button>
        {problem && (
          <p role="alert" className="absolute inset-x-4 bottom-full mx-auto max-w-md -translate-y-1 rounded-xl bg-[#4c0519] px-4 py-3 text-center text-base font-semibold text-white">
            {problem}
          </p>
        )}
      </div>

      {open && (
        <div className="fixed inset-0 z-40 flex flex-col justify-end lg:hidden" onKeyDown={(e) => e.key === "Escape" && setOpen(null)}>
          <button type="button" aria-label="Close" onClick={() => setOpen(null)} className="flex-1 bg-[#4c0519]/40" />
          <div role="dialog" aria-modal="true" aria-label={BLANKS[open].ask} className="-mt-5 max-h-[70dvh] overflow-y-auto rounded-t-[22px] bg-white px-5 pb-8 pt-6">
            {picker("sheet")}
          </div>
        </div>
      )}
    </main>
  );
}

function Picker({ blank, value, taken, onPick, focus }: { blank: Blank; value: string; taken: string[]; onPick: (v: string) => void; focus: boolean }) {
  const [draft, setDraft] = useState(String(value));
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (focus) input.current?.focus();
  }, [focus]);

  return (
    <>
      <h2 className="mb-4 text-xl font-bold text-[#4c0519] lg:text-[30px] lg:leading-tight">{blank.ask}</h2>
      {blank.choices ? (
        <div className="flex flex-wrap gap-2.5">
          {blank.choices
            .filter((c) => c.value === value || !taken.includes(c.value))
            .map((c) => (
              <button
                key={c.value}
                type="button"
                aria-pressed={c.value === value}
                onClick={() => onPick(c.value)}
                className={cn(
                  "min-h-[48px] rounded-xl border-2 px-4 pt-1 text-left text-xl text-rose-700 [font-family:Kalam,cursive] focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900",
                  c.value === value ? "border-rose-600 bg-rose-100" : "border-rose-200 bg-white hover:border-rose-400"
                )}
              >
                {c.words}
              </button>
            ))}
        </div>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) onPick(draft.trim());
          }}
          className="flex gap-2.5"
        >
          <input
            ref={input}
            aria-label={blank.ask}
            value={draft}
            onChange={(e) => setDraft(blank.numeric ? e.target.value.replace(/\D/g, "") : e.target.value)}
            inputMode={blank.numeric ? "numeric" : undefined}
            maxLength={blank.numeric ? 3 : 80}
            placeholder={blank.hint}
            className="h-14 min-w-0 flex-1 rounded-xl border-2 border-rose-700 bg-white px-4 pt-1 text-[23px] text-rose-700 [font-family:Kalam,cursive] placeholder:text-rose-900/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900"
          />
          <button type="submit" className="h-14 rounded-xl bg-rose-700 px-5 text-lg font-bold text-white">
            Done
          </button>
        </form>
      )}
    </>
  );
}

function Sealed({ name, onEnter, onMore }: { name: string; onEnter: () => void; onMore: () => void }) {
  return (
    <main className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#ffd9de] px-7 py-10 text-center text-stone-800 [font-family:Figtree,system-ui,sans-serif]">
      <Fonts families="family=Figtree:wght@400;500;600;700&family=Kalam:wght@400" />
      <Envelope className="w-full max-w-[340px]" />
      <h1 className="mt-8 text-[34px] font-bold leading-tight lg:text-[42px]">Your letter is sealed, {name}</h1>
      <p className="mt-3 max-w-md text-lg">One thing remains. Answer the rest of the questions and add a photo, and knights will be able to see you.</p>
      <button type="button" onClick={onMore} className="mt-10 min-h-[56px] w-full max-w-md rounded-2xl bg-rose-600 px-6 text-lg font-bold text-white hover:bg-rose-700">
        Finish my profile
      </button>
      <button type="button" onClick={onEnter} className="mt-2 min-h-[48px] px-5 text-[17px] font-semibold text-rose-800">
        Look around first
      </button>
    </main>
  );
}
