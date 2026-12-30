import { cn } from "@/lib/utils";
import type { SettingsField } from "@/lib/settingsFields";

// 16px text: anything smaller makes iPhones zoom in when a field is tapped.
const box =
  "w-full rounded-lg border border-stone-400 bg-white px-3.5 text-base text-stone-900 placeholder:text-stone-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700";

export function FieldEditor({
  field,
  value,
  unanswered,
  onChange,
}: {
  field: SettingsField;
  value: any;
  unanswered?: boolean;
  onChange: (value: any) => void;
}) {
  const id = `field-${field.key}`;
  const options = field.options ?? [];

  if (field.kind === "three") {
    const picked: string[] = Array.isArray(value) ? value : [];
    // Keep older answers visible even if they are no longer offered.
    const shown = [...options, ...picked.filter((p) => !options.some((o) => o.value === p)).map((p) => ({ value: p, label: p }))];
    const full = picked.length >= 3;
    return (
      <div role="group" aria-labelledby={id} className="sm:col-span-2">
        <p id={id} className="mb-2 font-semibold">
          {field.label}
          <span className="ml-2 font-normal text-stone-600">
            {full ? "Tap one to swap it out" : `${picked.length} of 3 chosen`}
          </span>
        </p>
        <div className="flex flex-wrap gap-2">
          {shown.map((o) => {
            const on = picked.includes(o.value);
            return (
              <button
                key={o.value}
                type="button"
                aria-pressed={on}
                disabled={full && !on}
                onClick={() => onChange(on ? picked.filter((p) => p !== o.value) : [...picked, o.value])}
                className={cn(
                  "min-h-[44px] rounded-lg border px-3.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-700",
                  on ? "border-rose-700 bg-rose-50 font-semibold text-rose-800" : "border-stone-400 bg-white disabled:border-stone-300 disabled:text-stone-500"
                )}
              >
                {o.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const current = value ?? "";
  const known = options.some((o) => o.value === current);
  const chosen = options.find((o) => o.value === current);

  return (
    <div className={field.kind === "long" ? "sm:col-span-2" : undefined}>
      <label htmlFor={id} className="mb-2 block font-semibold">
        {field.label}
        {unanswered && <span className="ml-2 text-sm font-semibold text-rose-700">Not answered</span>}
      </label>
      {field.kind === "long" ? (
        <textarea
          id={id}
          rows={4}
          value={current}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={cn(box, "block py-3")}
        />
      ) : field.kind === "choice" ? (
        <>
          <span className="relative block">
            <select id={id} value={current} onChange={(e) => onChange(e.target.value)} className={cn(box, "h-12 appearance-none truncate pr-10")}>
              {!current && <option value="">Choose one</option>}
              {current && !known && <option value={current}>{current}</option>}
              {options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            <svg aria-hidden="true" viewBox="0 0 14 9" className="pointer-events-none absolute right-3.5 top-1/2 h-2 w-3.5 -translate-y-1/2" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M1 1l6 6 6-6" />
            </svg>
          </span>
          {/* Some short labels stand for a full statement that others will read. */}
          {chosen && chosen.value.length > 60 && (
            <p className="mt-2 text-sm text-stone-600">Your profile says: {chosen.value}</p>
          )}
        </>
      ) : (
        <input
          id={id}
          type={field.kind === "number" ? "number" : "text"}
          inputMode={field.kind === "number" ? "numeric" : undefined}
          min={field.kind === "number" ? 0 : undefined}
          value={current}
          placeholder={field.placeholder}
          onChange={(e) => onChange(e.target.value)}
          className={cn(box, "h-12")}
        />
      )}
    </div>
  );
}
