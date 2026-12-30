import { useRef, useState } from "react";
import { useRouter } from "next/router";
import { BAND_COLORS, FamilyCrest, SHIELD_COLORS, SKILL_SYMBOLS } from "@/components/FamilyCrest";
import { answersFor, type SignUp } from "@/lib/signUp";
import { cn } from "@/lib/utils";
import { BackButton, Fonts, PhotoFrame } from "./shared";

// Patriarchs join by building a family crest, one answer at a time.

const STEPS = [
  { id: "name", title: "Every house needs a name", hint: "We will start your family crest with it.", needs: ["first_name", "last_name", "location"] },
  { id: "faith", title: "Where does your family worship?", needs: ["church", "denomination"] },
  { id: "daughter", title: "Tell us about your daughter", needs: ["age", "race"] },
  { id: "looks", title: "What does she look like?", hint: "Her eyes color the shield and her hair colors the band.", needs: ["eye_color", "hair_color"] },
  { id: "skills", title: "What is she good at?", hint: "Pick up to 3 for the shield.", needs: [], field: "skills" },
  { id: "values", title: "What does she hold dear?", hint: "Pick up to 3. The first is your motto.", needs: [], field: "traditional_values" },
  { id: "guide", title: "How closely will you guide her courtship?", hint: "Your answer sets the stars across the top.", needs: [], field: "courtship_involvement" },
  { id: "photo", title: "Add a photo", hint: "Suitors will see it beside your crest.", needs: [], field: "profile_image" },
] as { id: string; title: string; hint?: string; needs: string[]; field?: string }[];

export function CrestBuilder({ signUp }: { signUp: SignUp }) {
  const router = useRouter();
  const { answers, set, check, join, saving, joined, problem, setProblem, isAnswered } = signUp;
  const [index, setIndex] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const step = STEPS[index];
  const last = index === STEPS.length - 1;

  const go = (to: number) => {
    setIndex(to);
    setProblem(null);
    window.scrollTo(0, 0);
    heading.current?.focus();
  };
  const next = () => {
    if (joined) return router.push("/settings");
    const missing = check(step.needs);
    if (missing) return setProblem(missing);
    if (last) return join();
    go(index + 1);
  };

  const text = (key: string, label: string, more: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <label className="block min-w-0 text-[17px] font-bold lg:text-[21px]">
      {label}
      <input
        value={answers[key] ?? ""}
        onChange={(e) => set(key, more.inputMode === "numeric" ? e.target.value.replace(/\D/g, "") : e.target.value)}
        maxLength={80}
        {...more}
        className="mt-1.5 block h-[52px] w-full rounded-xl border-2 border-stone-400 bg-white px-3.5 text-xl font-medium placeholder:text-stone-500 focus:border-rose-700 focus:outline-none lg:h-[62px] lg:text-2xl"
      />
    </label>
  );
  const options = (key: string, columns: string, more: { label?: string; colors?: Record<string, string>; symbols?: boolean; three?: boolean } = {}) => {
    const picked: string[] = more.three ? answers[key] ?? [] : [answers[key]];
    return (
      <div role="group" aria-label={more.label ?? step.title}>
        {more.label && <p className="mb-1.5 text-[17px] font-bold lg:text-[21px]">{more.label}</p>}
        <div className={cn("grid gap-2 lg:gap-3", columns)}>
          {answersFor("patriarch", key).map((value) => {
            const on = picked.includes(value);
            return (
              <button
                key={value}
                type="button"
                aria-pressed={on}
                disabled={more.three && !on && picked.length >= 3}
                onClick={() => set(key, more.three ? (on ? picked.filter((p) => p !== value) : [...picked, value]) : value)}
                className={cn(
                  "flex min-h-[46px] min-w-0 items-center gap-2 rounded-xl border-2 px-2.5 py-1.5 text-left text-[17px] font-medium leading-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 lg:min-h-[56px] lg:px-4 lg:text-xl",
                  on ? "border-rose-600 bg-rose-100" : "border-stone-300 bg-white hover:border-stone-500 disabled:text-stone-500 disabled:hover:border-stone-300"
                )}
              >
                {more.colors && <span className="h-6 w-6 shrink-0 rounded-full" style={{ background: more.colors[value] }} />}
                {more.symbols && (
                  <svg viewBox="0 0 24 24" className="h-[22px] w-[22px] shrink-0" fill="#9f1239" fillRule="evenodd" aria-hidden="true">
                    <path d={SKILL_SYMBOLS[value]} />
                  </svg>
                )}
                <span className="min-w-0">{value}</span>
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const screens: Record<string, React.ReactNode> = {
    name: (
      <div className="grid grid-cols-2 gap-x-2.5 gap-y-3 lg:gap-y-5">
        {text("first_name", "Your first name", { autoComplete: "given-name" })}
        {text("last_name", "Family name", { autoComplete: "family-name" })}
        <div className="col-span-2">{text("location", "Where your family lives", { placeholder: "City, State" })}</div>
      </div>
    ),
    faith: <div className="space-y-4">{text("church", "Church", { placeholder: "Church name" })}{options("denomination", "grid-cols-2", { label: "Denomination" })}</div>,
    daughter: <div className="space-y-4">{text("age", "Her age", { inputMode: "numeric", maxLength: 3, placeholder: "18 or older" })}{options("race", "grid-cols-3", { label: "Her race" })}</div>,
    looks: <div className="space-y-4">{options("eye_color", "grid-cols-3", { label: "Her eyes", colors: SHIELD_COLORS })}{options("hair_color", "grid-cols-3", { label: "Her hair", colors: BAND_COLORS })}</div>,
    skills: options("skills", "grid-cols-2", { symbols: true, three: true }),
    values: options("traditional_values", "grid-cols-1 xl:grid-cols-2", { three: true }),
    guide: options("courtship_involvement", "grid-cols-1"),
    photo: (
      <PhotoFrame value={answers.profile_image} onChange={(url) => set("profile_image", url)} className="h-52 w-52 rounded-2xl border-[3px] border-dashed border-rose-800 bg-rose-50 text-rose-800 lg:h-80 lg:w-80">
        <span className="text-xl font-bold">Choose a photo</span>
      </PhotoFrame>
    ),
  };

  const title = joined ? `Your crest is ready, ${answers.first_name}` : step.title;
  const hint = joined ? "It sits on your family's profile, and it changes whenever your answers do. Answer the rest of the questions, and knights will be able to see you." : step.hint;
  const skipping = !!step.field && !isAnswered(step.field);
  const nextLabel = joined ? "Finish our profile" : saving ? "Raising your banner..." : last ? (skipping ? "Join, add a photo later" : "Join the Realm") : skipping ? "Skip for now" : "Next";

  return (
    <main className="flex min-h-[100dvh] flex-col bg-[#4c0519] text-stone-900 [font-family:'Alegreya_Sans',system-ui,sans-serif] lg:flex-row">
      <Fonts families="family=Alegreya+Sans:wght@400;500;700;800&family=Grenze+Gotisch:wght@500" />
      <div className="relative shrink-0 pb-2 pt-3 text-white lg:sticky lg:top-0 lg:h-[100dvh] lg:w-[48%] lg:pt-8">
        {!joined && <BackButton className="absolute left-1.5 top-2 lg:left-7 lg:top-6" onClick={() => (index ? go(index - 1) : router.push("/join"))} label={index ? "Previous step" : "Back to who is joining"} />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Courtingly" className="mx-auto h-6 brightness-0 invert lg:h-11" />
        <FamilyCrest profile={answers} onDark className="mx-auto mt-2 w-[235px] lg:mt-6 lg:w-[min(500px,62dvh,85%)] lg:[&>p]:text-xl" />
      </div>
      <div className="flex flex-1 flex-col rounded-t-3xl bg-white px-5 pb-5 pt-4 lg:rounded-none lg:px-16 lg:py-12">
        <div role="img" aria-label={joined ? "Finished" : `Step ${index + 1} of ${STEPS.length}`} className="mb-3 flex items-center gap-1.5 lg:mb-11">
          {STEPS.map((s, i) => (
            <span key={s.id} className={cn("h-[9px] flex-1 rounded-full", joined || i <= index ? "bg-rose-600" : "bg-stone-200")} />
          ))}
          <span className="ml-1.5 text-[17px] font-bold">{joined ? "Done" : `${index + 1} of ${STEPS.length}`}</span>
        </div>
        <h1 ref={heading} tabIndex={-1} className="text-[26px] font-extrabold leading-[1.08] outline-none lg:text-[46px]">{title}</h1>
        {hint && <p className="mt-1 text-[17px] leading-snug text-stone-700 lg:mt-2 lg:text-[22px]">{hint}</p>}
        <div className="flex-1 pb-4 pt-3 lg:pt-7">{!joined && screens[step.id]}</div>
        <div className="sticky bottom-0 -mx-5 bg-white px-5 pb-2 pt-2 lg:-mx-2 lg:px-2">
          {problem && <p role="alert" className="mb-2 rounded-xl bg-red-50 px-4 py-3 text-lg font-bold text-red-700">{problem}</p>}
          <button type="button" onClick={next} disabled={saving} className="min-h-[54px] w-full rounded-[14px] bg-rose-600 px-6 text-xl font-bold text-white hover:bg-rose-700 focus:outline-none focus-visible:ring-4 focus-visible:ring-stone-900 disabled:opacity-70 lg:min-h-[64px]">
            {nextLabel}
          </button>
          {joined && (
            <button type="button" onClick={() => router.push("/profiles")} className="mt-1 min-h-[48px] w-full text-lg font-bold text-rose-800">
              Look around first
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
