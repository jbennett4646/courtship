import Link from "next/link";
import { ProfilePhoto } from "@/components/ProfilePhoto";

const list = (v: unknown) => (Array.isArray(v) ? v.join(", ") : v);

// At-a-glance profile beside the conversation on wide screens.
export function ProfilePanel({ person }: { person: any }) {
  const facts = [
    ["Denomination", person.denomination],
    ["Church", person.church],
    ["Career", person.knight_career],
    ["Family size", person.family_goals],
    ["Interests", list(person.interests)],
    ["Courtship involvement", person.courtship_involvement],
  ].filter(([, value]) => value);

  return (
    <div className="h-full space-y-4 overflow-y-auto p-6">
      <ProfilePhoto person={person} className="aspect-square w-full rounded-2xl text-6xl" />
      {person.bio && <p className="break-words text-[15px]">{person.bio}</p>}
      <dl className="space-y-3">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-[13px] text-muted-foreground">{label}</dt>
            <dd className="break-words text-[15px]">{value}</dd>
          </div>
        ))}
      </dl>
      <Link
        href={`/profiles?view=${person.id}`}
        className="flex h-11 items-center justify-center rounded-full border border-zinc-300 text-sm font-semibold hover:bg-muted"
      >
        View full profile
      </Link>
    </div>
  );
}
