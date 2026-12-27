import Link from "next/link";
import { Check, Minus } from "lucide-react";
import { FamilyCrest } from "@/components/FamilyCrest";
import { ProfilePhoto, fullName } from "@/components/ProfilePhoto";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import type { FilterItem } from "@/lib/profileFilters";
import { askedFor, profileSections } from "@/lib/profileView";

// One person's full profile.
export function ProfileView({ profile, items = [], canMessage }: { profile: any; items?: FilterItem[]; canMessage: boolean }) {
  const patriarch = profile.type === "patriarch";
  const asked = askedFor(profile, items);
  const name = fullName(profile);

  // The photo opens full size, uncropped.
  const photo = (className: string) =>
    profile.profile_image ? (
      <Dialog>
        <DialogTrigger asChild>
          <button type="button" aria-label={`See ${name}'s photo full size`} className="block w-full focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-rose-500">
            <ProfilePhoto person={profile} className={className} />
          </button>
        </DialogTrigger>
        <DialogContent className="max-h-[90vh] max-w-[90vw] p-0">
          <DialogTitle className="sr-only">{name}</DialogTitle>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={profile.profile_image} alt={name} className="mx-auto max-h-[85vh] max-w-full object-contain" />
        </DialogContent>
      </Dialog>
    ) : (
      <ProfilePhoto person={profile} className={className} />
    );

  return (
    <article className="overflow-clip rounded-2xl bg-white shadow-lg shadow-stone-900/10 lg:grid lg:grid-cols-[42%_minmax(0,1fr)]">
      {patriarch ? (
        <div className="flex items-center justify-center bg-[#4c0519] px-8 py-7">
          <FamilyCrest profile={profile} onDark className="w-full max-w-[250px] lg:sticky lg:top-24 lg:max-w-[380px] lg:self-start [&>p]:text-lg" />
        </div>
      ) : (
        <div className="lg:bg-stone-50">
          <div className="lg:sticky lg:top-0">{photo("h-[340px] w-full text-8xl sm:h-[460px] lg:h-[min(680px,100vh)]")}</div>
        </div>
      )}

      <div className="min-w-0 px-5 py-6 sm:px-8 lg:px-11 lg:py-10">
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-[30px] font-bold leading-tight tracking-tight lg:text-[40px]">
              {patriarch ? `The ${profile.last_name} family` : name}
              {!patriarch && profile.age ? `, ${profile.age}` : ""}
            </h2>
            {patriarch && (
              <p className="mt-1.5 text-lg">
                {profile.first_name}&apos;s daughter{profile.age ? `, ${profile.age}` : ""}
              </p>
            )}
            {profile.location && <p className="mt-1 text-lg text-stone-600">{profile.location}</p>}
          </div>
          {patriarch && profile.profile_image && <div className="w-20 shrink-0 overflow-hidden rounded-full lg:w-24">{photo("aspect-square w-full")}</div>}
        </div>

        {profile.bio && <p className="mt-4 max-w-[36em] whitespace-pre-line break-words text-lg leading-relaxed lg:text-xl lg:leading-relaxed">{profile.bio}</p>}

        {canMessage && (
          <Link
            href={`/messages/${profile.id}`}
            className="mt-6 inline-flex min-h-[50px] items-center rounded-xl bg-rose-700 px-6 text-lg font-semibold text-white hover:bg-rose-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-300"
          >
            Write to {patriarch ? `Mr. ${profile.last_name}` : profile.first_name}
          </Link>
        )}

        {asked.length > 0 && (
          <section className="mt-8">
            <h3 className="mb-3 text-lg font-bold">What you asked for</h3>
            <ul className="grid grid-cols-2 gap-x-5 gap-y-3">
              {asked.map((a) => (
                <li key={a.label} className="flex gap-2.5 leading-snug">
                  {a.met ? <Check aria-hidden="true" className="h-5 w-5 shrink-0 text-rose-700" strokeWidth={3} /> : <Minus aria-hidden="true" className="h-5 w-5 shrink-0 text-stone-500" strokeWidth={3} />}
                  <span className="min-w-0">
                    <span className="block font-semibold">
                      {a.label}
                      <span className="sr-only">{a.met ? ", yes" : a.blank ? "" : ", no"}</span>
                    </span>
                    <span className="block break-words text-[15px] text-stone-600">
                      {a.wanted}
                      {!a.met && a.blank && " (not answered yet)"}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {profileSections(profile).map((section) => (
          <section key={section.name} className="mt-8 border-t border-stone-200 pt-6">
            <h3 className="mb-3 text-lg font-bold">{section.name}</h3>
            <dl className="grid grid-cols-2 gap-x-5 gap-y-4">
              {section.answers.map(({ label, value }) => (
                <div key={label} className="min-w-0">
                  <dt className="text-[15px] text-stone-600">{label}</dt>
                  <dd className="break-words font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </article>
  );
}
