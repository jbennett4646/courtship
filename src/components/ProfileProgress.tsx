import Link from "next/link";
import { progressOf } from "@/lib/settingsFields";

// How close someone's own profile is to being shown to others.
export function ProfileProgress({ profile, link }: { profile: any; link?: boolean }) {
  const { left, percent } = progressOf(profile);
  if (!left) return null;
  return (
    <section aria-label="Your profile's progress" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 sm:flex sm:items-center sm:gap-6 sm:px-6">
      <div className="min-w-0 flex-1">
        <p className="text-lg font-bold leading-snug">Your profile is {percent}% complete</p>
        <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-rose-200">
          <div className="h-full rounded-full bg-rose-700" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-2 leading-snug text-stone-700">
          {left} left to go. Until you finish, others can&apos;t see you and you can&apos;t show interest in anyone.
        </p>
      </div>
      {link && (
        <Link href="/settings" className="mt-3 flex min-h-[46px] shrink-0 items-center justify-center rounded-xl bg-rose-700 px-5 font-semibold text-white hover:bg-rose-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-rose-300 sm:mt-0">
          Finish my profile
        </Link>
      )}
    </section>
  );
}
