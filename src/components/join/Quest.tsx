import { useRef, useState } from "react";
import { useRouter } from "next/router";
import { EYE_COLORS, HAIR_COLORS, answersFor, type SignUp } from "@/lib/signUp";
import { HEIGHT_OPTIONS } from "@/lib/profileFilters";
import { MAX_AGE, MIN_AGE } from "@/lib/profileRules";
import { cn } from "@/lib/utils";
import { Castle, Cat, Church, Dog, Helmet, KnightPortrait } from "./art";
import { BackButton, Fonts, PhotoFrame } from "./shared";

// Knights join by answering one illustrated question at a time.

const STEPS = [
  { id: "name", ground: "#ffd166", needs: ["first_name", "last_name", "location"] },
  { id: "age", ground: "#9bd1ff", needs: ["age"] },
  { id: "look", ground: "#ffb3b8", needs: ["hair_color", "eye_color"] },
  { id: "build", ground: "#cfe58a", needs: ["height", "race"] },
  { id: "faith", ground: "#d9c6ff", needs: ["church", "denomination"] },
  { id: "pets", ground: "#a7e3b8", needs: [] },
  { id: "table", ground: "#ffc3a0", needs: [] },
  { id: "photo", ground: "#9bd1ff", needs: [] },
];

const PETS: [string, string][] = [["I have dogs", "Dogs"], ["I have cats", "Cats"], ["I have dogs and cats", "Dogs and cats"], ["I don't have pets", "No pets"]];
const FAMILY: [string, string, number][] = [
  ["Large family (4+ children)", "4 or more", 5],
  ["Medium family (2-3 children)", "2 or 3", 3],
  ["Small family (1-2 children)", "1 or 2", 2],
  ["Open to God's plan", "God's plan", 6],
];
const asIs = (key: string): [string, string][] => answersFor("knight", key).map((v) => [v, v]);

const START_AGE = 25;
const START_HEIGHT = HEIGHT_OPTIONS.indexOf("5'9");

export function Quest({ signUp }: { signUp: SignUp }) {
  const router = useRouter();
  const { answers, set, check, join, saving, joined, problem, setProblem } = signUp;
  const [step, setStep] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const { id, ground, needs } = joined ? { id: "done", ground: "#ff8a8f", needs: [] as string[] } : STEPS[step];
  const name = answers.first_name?.trim() || "friend";

  const go = (to: number) => {
    setStep(to);
    setProblem(null);
    window.scrollTo(0, 0);
    heading.current?.focus();
  };
  const next = () => {
    if (joined) return router.push("/settings");
    const missing = check(needs);
    if (missing) return setProblem(missing);
    if (step === STEPS.length - 1) return join();
    go(step + 1);
  };

  const title = {
    name: "What should we call you?",
    age: `How old are you, ${name}?`,
    look: "What do you look like?",
    build: "How tall are you?",
    faith: "Where are you on Sundays?",
    pets: "Who greets you at the door?",
    table: "How full is your dinner table one day?",
    photo: `Show us your face, ${name}`,
    done: `Welcome to the realm, ${name}`,
  }[id];

  const optional = (id === "pets" && !answers.pets) || (id === "table" && !answers.family_goals);
  const nextLabel = joined ? "Finish my profile" : saving ? "Opening the gates..." : id === "photo" ? (answers.profile_image ? "Join the Realm" : "Join, add a photo later") : optional ? "Skip for now" : "Next";

  const choices = (key: string, options: [string, string][], columns = "grid-cols-2") => (
    <div className={cn("grid gap-2.5", columns)}>
      {options.map(([value, label]) => {
        const on = answers[key] === value;
        return (
          <button key={value} type="button" aria-pressed={on} onClick={() => set(key, value)} className={cn("min-h-[56px] rounded-[20px] px-2 text-[19px] font-semibold leading-tight focus:outline-none focus-visible:ring-4 focus-visible:ring-stone-900/50", on ? "bg-stone-900 text-white" : "bg-white")}>
            {label}
          </button>
        );
      })}
    </div>
  );
  const text = (key: string, label: string, placeholder?: string, autoComplete?: string) => (
    <label className="block min-w-0 text-lg font-semibold">
      {label}
      <input
        value={answers[key] ?? ""}
        onChange={(e) => set(key, e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        maxLength={80}
        className="mt-1.5 block h-16 w-full rounded-[20px] bg-white px-[18px] text-2xl font-extrabold placeholder:font-medium placeholder:text-stone-500 focus:outline-none focus-visible:ring-4 focus-visible:ring-stone-900/50"
      />
    </label>
  );
  const swatches = (key: string, label: string, colors: Record<string, string>) => (
    <div role="group" aria-label={label}>
      <p className="mb-1.5 text-lg font-semibold">{label}</p>
      <div className="flex gap-1">
        {answersFor("knight", key).map((value) => {
          const on = answers[key] === value;
          return (
            <button key={value} type="button" aria-pressed={on} onClick={() => set(key, value)} className={cn("min-w-0 flex-1 rounded-xl py-0.5 text-[15px] focus:outline-none focus-visible:ring-4 focus-visible:ring-stone-900/50 lg:text-[17px]", on && "font-extrabold")}>
              <span className={cn("mx-auto mb-1 block h-[46px] w-[46px] rounded-full border-[5px] lg:h-[62px] lg:w-[62px]", on ? "border-stone-900" : "border-white")} style={{ background: colors[value] }} />
              {value}
            </button>
          );
        })}
      </div>
    </div>
  );
  // Nothing is assumed: the number shows only once the person has set it.
  const slider = (label: string, less: string, more: string, value: number | null, start: number, min: number, max: number, onChange: (n: number) => void, spoken?: string) => {
    const move = (by: number) => onChange(value === null ? start : Math.min(max, Math.max(min, value + by)));
    const round = "h-[60px] w-[60px] shrink-0 rounded-full bg-white text-[34px] leading-none focus:outline-none focus-visible:ring-4 focus-visible:ring-stone-900/50";
    return (
      <div className="flex w-full max-w-[460px] items-center gap-3">
        <button type="button" aria-label={less} onClick={() => move(-1)} className={round}>−</button>
        <input type="range" aria-label={label} aria-valuetext={value === null ? "Not set yet" : spoken} min={min} max={max} value={value ?? start} onChange={(e) => onChange(Number(e.target.value))} onClick={(e) => value === null && onChange(Number(e.currentTarget.value))} className="h-11 min-w-0 flex-1 accent-stone-900" />
        <button type="button" aria-label={more} onClick={() => move(1)} className={round}>+</button>
      </div>
    );
  };

  const age = answers.age === undefined || answers.age === "" ? null : Number(answers.age);
  const height = answers.height ? HEIGHT_OPTIONS.indexOf(answers.height) : null;
  const hairColor = HAIR_COLORS[answers.hair_color] ?? "#fff";
  const eyeColor = EYE_COLORS[answers.eye_color] ?? "#d6d3d1";
  const portrait = (className: string) => <KnightPortrait className={className} hairColor={hairColor} eyeColor={eyeColor} />;
  const dog = answers.pets?.includes("dogs");
  const cat = answers.pets?.includes("cats");
  const kids = FAMILY.find(([v]) => v === answers.family_goals);
  const planned = kids?.[0] === "Open to God's plan";

  const pets = (
    <div className="relative h-[250px] w-[350px] max-w-full">
      <div className="absolute inset-x-0 bottom-0 h-3.5 rounded-full bg-stone-900" />
      <Dog className={cn("absolute bottom-3.5 left-3 w-[180px] transition duration-300 motion-reduce:transition-none", !dog && "translate-y-10 opacity-0")} />
      <Cat className={cn("absolute bottom-3.5 right-2 w-[134px] transition duration-300 motion-reduce:transition-none", !cat && "translate-y-10 opacity-0")} />
    </div>
  );
  const table = (
    <div className="flex h-[190px] w-[330px] max-w-full items-center justify-between rounded-[40px] bg-[#a85d2b] px-4 shadow-[0_10px_0_#6b3816]">
      <span className="h-[62px] w-[62px] shrink-0 rounded-full border-[9px] border-white bg-[#ffd9de]" />
      <span className="flex w-[156px] flex-wrap justify-center gap-3.5">
        {Array.from({ length: kids?.[2] ?? 0 }, (_, i) => (
          <span key={i} className={cn("h-[42px] w-[42px] rounded-full border-white", planned ? "border-[3px] border-dashed" : "border-[6px] bg-[#ffd166]")} />
        ))}
      </span>
      <span className="h-[62px] w-[62px] shrink-0 rounded-full border-[9px] border-white bg-[#9bd1ff]" />
    </div>
  );
  const photo = (
    <PhotoFrame value={answers.profile_image} onChange={(url) => set("profile_image", url)} className="h-[320px] w-[290px] max-w-full rounded-[34px] border-[10px] border-white bg-white lg:h-[460px] lg:w-[400px]">
      <svg viewBox="0 0 24 24" className="h-20 w-20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round">
        <path d="M3 7h4l2-3h6l2 3h4v13H3Z" />
        <circle cx="12" cy="13" r="4" />
      </svg>
      <span className="mt-2 text-2xl font-extrabold">Add a photo</span>
    </PhotoFrame>
  );

  // The controls for each step, and the picture beside them on wide screens.
  // `both` pictures also show above the controls on a phone.
  const screens: Record<string, { controls?: React.ReactNode; picture: React.ReactNode; both?: React.ReactNode }> = {
    name: {
      controls: (
        <div className="grid gap-3.5 sm:grid-cols-2">
          {text("first_name", "First name", undefined, "given-name")}
          {text("last_name", "Last name", undefined, "family-name")}
          <div className="sm:col-span-2">{text("location", "Where you live", "City, State")}</div>
        </div>
      ),
      picture: <Helmet className="w-[440px] max-w-[80%]" />,
    },
    age: {
      controls: slider("Age", "One year younger", "One year older", age, START_AGE, MIN_AGE, MAX_AGE, (n) => set("age", n)),
      both: <span className="text-[190px] font-extrabold leading-none tracking-[-0.05em]">{age ?? "?"}</span>,
      picture: <span className="text-[360px] font-extrabold leading-none tracking-[-0.06em]">{age ?? "?"}</span>,
    },
    look: {
      controls: <div className="space-y-4 lg:space-y-6">{swatches("hair_color", "Hair", HAIR_COLORS)}{swatches("eye_color", "Eyes", EYE_COLORS)}</div>,
      both: portrait("h-[220px]"),
      picture: portrait("w-[460px] max-w-[80%]"),
    },
    build: {
      controls: (
        <div className="space-y-5">
          <p aria-hidden="true" className={cn("flex h-[96px] items-center justify-center font-extrabold tracking-[-0.04em] lg:justify-start", (answers.height?.length ?? 0) > 4 ? "text-[56px]" : "text-[104px]")}>{answers.height ?? "?"}</p>
          {slider("Height", "Shorter", "Taller", height, START_HEIGHT, 0, HEIGHT_OPTIONS.length - 1, (n) => set("height", HEIGHT_OPTIONS[n]), answers.height)}
          <div role="group" aria-label="Race">
            <p className="mb-1.5 text-lg font-semibold">Race</p>
            {choices("race", asIs("race"), "grid-cols-3 xl:grid-cols-5")}
          </div>
        </div>
      ),
      picture: (
        <div className="relative h-[700px] w-[440px] self-end">
          <div className="absolute bottom-0 left-5 h-[640px] w-[66px] rounded-t-[10px] bg-white" />
          <div className="absolute bottom-0 left-5 h-[640px] w-[34px]" style={{ background: "repeating-linear-gradient(0deg,#1c1917 0 4px,transparent 4px 17px)" }} />
          <div className="absolute bottom-0 left-[140px] flex w-[260px] flex-col items-center">
            {portrait("relative z-10 -mb-[34px] w-[200px]")}
            <div className="flex w-[250px] justify-center rounded-t-[70px] bg-blue-700 transition-[height] duration-300 motion-reduce:transition-none" style={{ height: 130 + (height ?? START_HEIGHT) * 17 }}>
              <svg viewBox="0 0 110 150" className="mt-[62px] h-[150px] w-[110px]" aria-hidden="true"><path d="M43 0h24v40h43v24H67v86H43V64H0V40h43Z" fill="#ffd166" /></svg>
            </div>
          </div>
        </div>
      ),
    },
    faith: {
      controls: (
        <div className="space-y-4">
          {text("church", "Church", "Church name")}
          <div role="group" aria-label="Denomination">
            <p className="mb-1.5 text-lg font-semibold">Denomination</p>
            {choices("denomination", asIs("denomination"), "grid-cols-2 [&>button]:text-[17px]")}
          </div>
        </div>
      ),
      picture: <Church className="w-[470px] max-w-[85%]" />,
    },
    pets: { controls: choices("pets", PETS), both: pets, picture: <div className="scale-150">{pets}</div> },
    table: { controls: choices("family_goals", FAMILY.map(([v, l]) => [v, l])), both: table, picture: <div className="scale-[1.45]">{table}</div> },
    photo: { controls: <p className="hidden max-w-[440px] text-2xl leading-snug lg:block">A clear photo of your face works best.</p>, both: photo, picture: photo },
    done: {
      controls: <p className="max-w-[470px] text-center text-xl leading-snug lg:text-left lg:text-2xl">One quest remains. Answer the rest of the questions and add a photo, and ladies will be able to see you.</p>,
      both: <Castle className="w-[230px]" />,
      picture: <Castle className="w-[480px] max-w-[80%]" />,
    },
  };
  const screen = screens[id];
  const done = joined ? 100 : Math.round(((step + 1) / (STEPS.length + 1)) * 100);

  return (
    <main className="flex min-h-[100dvh] text-stone-900 transition-colors duration-300 [font-family:'Bricolage_Grotesque',system-ui,sans-serif] motion-reduce:transition-none" style={{ background: ground }}>
      <Fonts families="family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,600;12..96,800" />
      <div className="flex w-full flex-col px-5 pb-6 pt-3 font-medium lg:w-1/2 lg:max-w-[660px] lg:py-9 lg:pl-[72px] lg:pr-0">
        <div className="flex h-20 shrink-0 items-center justify-between gap-5 lg:justify-start">
          {joined ? <span className="w-12" /> : <BackButton className="-ml-3" onClick={() => (step ? go(step - 1) : router.push("/join"))} label={step ? "Previous question" : "Back to who is joining"} />}
          <div role="img" aria-label={joined ? "Finished" : `Step ${step + 1} of ${STEPS.length}`} className="relative h-[76px] w-[200px] shrink-0">
            {/* The logo key fills in as the steps are done. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="" className="absolute inset-0 h-full w-full opacity-25 brightness-0" />
            <div className="absolute inset-y-0 left-0 overflow-hidden transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${done}%` }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt="" className="h-[76px] w-[200px] max-w-none brightness-0" />
            </div>
          </div>
          <span className="w-12 whitespace-nowrap text-right text-lg font-semibold">{joined ? "Done" : `${step + 1} of ${STEPS.length}`}</span>
        </div>
        <div className="flex flex-1 flex-col lg:justify-center">
          <h1 ref={heading} tabIndex={-1} className="mb-5 mt-3 text-[40px] font-extrabold leading-none tracking-[-0.02em] outline-none lg:mb-8 lg:text-[64px]">{title}</h1>
          {screen.both && <div className="flex flex-1 items-center justify-center py-3 lg:hidden">{screen.both}</div>}
          {screen.controls}
        </div>
        {problem && <p role="alert" className="mt-4 rounded-2xl bg-white px-4 py-3 text-lg font-semibold text-red-700">{problem}</p>}
        <button type="button" onClick={next} disabled={saving} className="mt-5 min-h-[62px] shrink-0 rounded-[22px] bg-stone-900 px-9 text-xl font-semibold text-white focus:outline-none focus-visible:ring-4 focus-visible:ring-white disabled:opacity-70 lg:min-w-[230px] lg:self-start">
          {nextLabel}
        </button>
        {joined && (
          <button type="button" onClick={() => router.push("/profiles")} className="mt-2 min-h-[48px] text-lg font-semibold underline underline-offset-4 lg:self-start">
            Look around first
          </button>
        )}
      </div>
      <div className="sticky top-0 hidden h-[100dvh] flex-1 items-center justify-center overflow-hidden lg:flex">{screen.picture}</div>
    </main>
  );
}
