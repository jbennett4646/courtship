import { ProfilePhoto, fullName } from "@/components/ProfilePhoto";
import { primary } from "@/components/courtship/parts";
import { cn } from "@/lib/utils";

const CONTACT = "josh@joshwbennett.com";

const Badge = () => <span className="inline-block rounded-full bg-[#4c0519] px-3 py-1 text-sm font-semibold text-[#f6d9a0]">Founder</span>;

// A small introduction above everyone else on Browse.
export function FounderCard({ person, onOpen }: { person: any; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="flex w-full items-center gap-3.5 rounded-2xl bg-white p-3 text-left shadow-md shadow-stone-900/10 transition-shadow hover:shadow-xl hover:shadow-stone-900/15 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-500">
      <ProfilePhoto person={person} className="h-14 w-14 rounded-full text-xl" />
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="text-lg font-bold leading-tight">{fullName(person)}</span>
          <Badge />
        </span>
        <span className="mt-0.5 block text-[15px] leading-snug text-stone-600">Say hello, or ask a question</span>
      </span>
    </button>
  );
}

// The founder's profile: who he is and how to reach him. No match buttons.
export function FounderProfile({ person }: { person: any }) {
  const facts = [person.location, person.church, person.denomination].filter(Boolean);
  return (
    <article className="overflow-clip rounded-2xl bg-white shadow-lg shadow-stone-900/10 lg:grid lg:grid-cols-[42%_minmax(0,1fr)]">
      <ProfilePhoto person={person} className="h-[340px] w-full text-8xl sm:h-[460px] lg:h-full lg:min-h-[560px]" />
      <div className="min-w-0 px-5 py-6 sm:px-8 lg:px-11 lg:py-10">
        <Badge />
        <h2 className="mt-3 break-words text-[30px] font-bold leading-tight tracking-tight lg:text-[40px]">{fullName(person)}</h2>
        {facts.length > 0 && <p className="mt-1 text-lg text-stone-600">{facts.join(" · ")}</p>}
        {person.bio && <p className="mt-4 max-w-[36em] whitespace-pre-line break-words text-lg leading-relaxed lg:text-xl lg:leading-relaxed">{person.bio}</p>}
        <p className="mt-6 text-lg font-semibold">Questions?</p>
        <a href={`mailto:${CONTACT}`} className={cn(primary, "mt-2 w-full sm:w-auto")}>Write to {person.first_name}</a>
        <p className="mt-2 text-stone-600">This opens an email to {CONTACT}.</p>
      </div>
    </article>
  );
}
