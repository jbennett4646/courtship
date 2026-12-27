import { Check } from "lucide-react";
import { ProfilePhoto, fullName } from "@/components/ProfilePhoto";
import type { RankedProfile } from "@/lib/profileFilters";

// Browse results: a photo list on phones, a photo grid on wider screens.
export function ProfileGrid({
  people,
  onOpen,
}: {
  people: RankedProfile<any>[];
  onOpen: (id: string) => void;
}) {
  return (
    <ul className="divide-y sm:grid sm:grid-cols-[repeat(auto-fill,minmax(210px,1fr))] sm:gap-x-5 sm:gap-y-7 sm:divide-y-0">
      {people.map(({ profile, matched }) => (
        <li key={profile.id}>
          <button
            type="button"
            onClick={() => onOpen(profile.id)}
            className="flex w-full items-center gap-4 rounded-2xl py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 sm:block sm:py-0"
          >
            <ProfilePhoto
              person={profile}
              className="h-20 w-20 rounded-2xl text-2xl sm:mb-2.5 sm:aspect-square sm:h-auto sm:w-full sm:text-5xl"
            />
            <span className="block min-w-0">
              <span className="block break-words text-[17px] font-semibold">
                {fullName(profile)}
                {profile.age ? `, ${profile.age}` : ""}
              </span>
              <span className="block text-sm text-muted-foreground">{profile.location}</span>
              {matched.length > 0 && (
                <span className="mt-0.5 flex flex-wrap gap-x-3 text-sm text-rose-700">
                  {matched.map((label) => (
                    <span key={label} className="inline-flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" strokeWidth={3} />
                      {label}
                    </span>
                  ))}
                </span>
              )}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
