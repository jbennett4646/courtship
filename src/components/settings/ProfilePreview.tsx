import { ImageUpload } from "@/components/ImageUpload";
import { ProfilePhoto, fullName } from "@/components/ProfilePhoto";
import type { PhotoHandler } from "@/hooks/useImageUpload";
import { shortAnswer } from "@/lib/settingsFields";

// The person's profile as they edit it.
export function ProfilePreview({ profile, onPhoto }: { profile: any; onPhoto: PhotoHandler }) {
  const patriarch = profile.type === "patriarch";
  const facts = [
    profile.denomination,
    profile.church,
    shortAnswer(profile.type, "family_goals", profile.family_goals),
    profile.pets === "I don't have pets" ? "" : shortAnswer(profile.type, "pets", profile.pets),
    ...(Array.isArray(profile.interests) && !profile.founder ? profile.interests : []),
  ].filter((fact, i, all) => fact && all.indexOf(fact) === i);

  return (
    <section
      aria-label="Your profile so far"
      className="flex overflow-hidden rounded-2xl bg-white shadow-lg shadow-stone-900/10 lg:block"
    >
      <ProfilePhoto person={profile} className="w-28 self-stretch text-4xl sm:w-44 lg:h-[270px] lg:w-full lg:text-7xl" />
      <div className="min-w-0 flex-1 p-4 lg:p-6">
        <p className="break-words text-xl font-bold leading-tight tracking-tight lg:text-[28px]">
          {fullName(profile)}
          {!patriarch && profile.age ? `, ${profile.age}` : ""}
        </p>
        {patriarch && !profile.founder && profile.age ? <p className="mt-1 text-stone-600">Daughter, {profile.age}</p> : null}
        {profile.location && <p className="mt-1 text-stone-600">{profile.location}</p>}
        {profile.bio && <p className="mt-3 hidden whitespace-pre-line break-words lg:block">{profile.bio}</p>}
        {facts.length > 0 && (
          <ul className="mt-3 hidden flex-wrap gap-1.5 sm:flex">
            {facts.map((fact) => (
              <li key={fact} className="rounded-lg bg-stone-100 px-2.5 py-1 text-sm font-medium">
                {fact}
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4">
          <ImageUpload buttonLabel={profile.profile_image ? "Change photo" : "Add a photo"} onUploadComplete={onPhoto} />
        </div>
      </div>
    </section>
  );
}
