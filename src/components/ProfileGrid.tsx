import { CourtingBadge } from "@/components/courtship/parts";
import { FamilyCrest } from "@/components/FamilyCrest";
import { ProfilePhoto, fullName } from "@/components/ProfilePhoto";
import type { FilterItem, RankedProfile } from "@/lib/profileFilters";
import { cardFacts } from "@/lib/profileView";
import { cn } from "@/lib/utils";

// Browse results: large portraits, or the family crest for a patriarch.
export function ProfileGrid({ people, items, courting, onOpen }: { people: RankedProfile<any>[]; items: FilterItem[]; courting?: Set<string>; onOpen: (id: string) => void }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fill,minmax(220px,1fr))] sm:gap-5">
      {people.map(({ profile }) => {
        const patriarch = profile.type === "patriarch";
        return (
          <li key={profile.id} className="min-w-0">
            <button
              type="button"
              onClick={() => onOpen(profile.id)}
              className="flex h-full w-full flex-col overflow-hidden rounded-2xl bg-white text-left shadow-md shadow-stone-900/10 transition-shadow hover:shadow-xl hover:shadow-stone-900/15 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-500"
            >
              {patriarch ? (
                <span className="flex aspect-[1/1.08] w-full shrink-0 items-center justify-center bg-[#4c0519] p-3 sm:p-5">
                  <FamilyCrest profile={profile} onDark className="w-full [&>p]:hidden" />
                </span>
              ) : (
                <ProfilePhoto person={profile} className="aspect-[1/1.08] w-full text-5xl sm:text-6xl" />
              )}
              <span className="block w-full p-3 sm:p-4">
                <span className="block break-words text-lg font-bold leading-tight tracking-tight sm:text-[22px]">
                  {patriarch ? `The ${profile.last_name} family` : fullName({ first_name: profile.first_name })}
                  {!patriarch && profile.age ? `, ${profile.age}` : ""}
                </span>
                {patriarch && (
                  <span className="mt-1 block text-[15px] text-stone-600">
                    {profile.first_name}&apos;s daughter{profile.age ? `, ${profile.age}` : ""}
                  </span>
                )}
                {profile.location && <span className="mt-0.5 block break-words text-[15px] text-stone-600">{profile.location}</span>}
                {courting?.has(profile.id) && <CourtingBadge className="mt-2" />}
                <span className="mt-2.5 flex flex-wrap gap-1.5">
                  {cardFacts(profile, items).map(({ text, match }) => (
                    <span key={text} className={cn("max-w-full break-words rounded-lg px-2 py-1 text-sm leading-tight", match ? "bg-rose-100 font-semibold text-rose-800" : "bg-stone-100 font-medium")}>
                      {match && <span className="sr-only">Matches: </span>}
                      {text}
                    </span>
                  ))}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
