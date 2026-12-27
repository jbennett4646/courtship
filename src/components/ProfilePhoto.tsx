import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Person = {
  first_name?: string | null;
  last_name?: string | null;
  profile_image?: string | null;
};

export const fullName = (p?: Person | null): string =>
  [p?.first_name, p?.last_name].filter(Boolean).join(" ") || "Member";

// A profile photo that falls back to initials when there is no photo or it
// fails to load. Size, shape and initials size come from className.
export function ProfilePhoto({
  person,
  className,
}: {
  person?: Person | null;
  className?: string;
}) {
  const src = person?.profile_image || "";
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);

  const initials = [person?.first_name, person?.last_name]
    .map((n) => n?.trim()?.[0] ?? "")
    .join("")
    .toUpperCase();

  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center overflow-hidden bg-rose-100 font-semibold text-rose-700",
        className
      )}
    >
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{initials || "?"}</span>
      )}
    </span>
  );
}
