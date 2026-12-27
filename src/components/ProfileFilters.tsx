import React, { useState } from "react";
import { Plus, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  HEIGHT_OPTIONS,
  describeItem,
  getCriterion,
  isItemSet,
  newFilterItem,
  sectionsFor,
  type FilterItem,
  type TargetType,
} from "@/lib/profileFilters";

// Long lists (skills, values) start short, with a "Show all" button.
const SHORT_LIST = 8;

const chip =
  "min-h-[44px] rounded-xl border px-4 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500";
const field =
  "h-11 w-full min-w-0 rounded-lg border border-stone-400 bg-white px-3 text-base text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500";
const iconButton =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-stone-600 hover:text-stone-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500";

type EditorProps = {
  item: FilterItem;
  targetType: TargetType;
  onChange: (changes: Partial<FilterItem>) => void;
};

// The controls for one criterion: a range, a text box, or tappable options.
function ItemEditor({ item, targetType, onChange }: EditorProps) {
  const [showAll, setShowAll] = useState(false);
  const criterion = getCriterion(item.key);
  if (!criterion) return null;

  if (criterion.kind === "age") {
    return (
      <div className="flex items-center gap-2">
        {(["min", "max"] as const).map((end) => (
          <input
            key={end}
            type="number"
            inputMode="numeric"
            min={18}
            max={100}
            value={item[end]}
            onChange={(e) => onChange({ [end]: e.target.value })}
            aria-label={end === "min" ? "Youngest age" : "Oldest age"}
            placeholder={end === "min" ? "From" : "To"}
            className={field}
          />
        ))}
      </div>
    );
  }

  if (criterion.kind === "height") {
    return (
      <div className="flex items-center gap-2">
        {(["min", "max"] as const).map((end) => (
          <select
            key={end}
            value={item[end]}
            onChange={(e) => onChange({ [end]: e.target.value })}
            aria-label={end === "min" ? "Shortest height" : "Tallest height"}
            className={field}
          >
            <option value="">{end === "min" ? "From" : "To"}</option>
            {HEIGHT_OPTIONS.map((h) => (
              <option key={h} value={h}>
                {h}
              </option>
            ))}
          </select>
        ))}
      </div>
    );
  }

  if (criterion.kind === "text") {
    return (
      <input
        type="text"
        value={item.text}
        onChange={(e) => onChange({ text: e.target.value })}
        aria-label={criterion.label}
        placeholder={criterion.placeholder}
        className={field}
      />
    );
  }

  const options = criterion.options?.(targetType) ?? [];
  const short = !showAll && options.length > SHORT_LIST;
  const visible = short
    ? options.filter((o, i) => i < SHORT_LIST - 2 || item.values.includes(o.value))
    : options;

  return (
    <div className="flex flex-wrap gap-2">
      {visible.map((o) => {
        const on = item.values.includes(o.value);
        return (
          <button
            key={o.value}
            type="button"
            aria-pressed={on}
            onClick={() =>
              onChange({
                values: on
                  ? item.values.filter((v) => v !== o.value)
                  : [...item.values, o.value],
              })
            }
            className={cn(
              chip,
              on
                ? "border-rose-600 bg-rose-50 font-semibold text-rose-800"
                : "border-stone-400 bg-white text-stone-900 hover:bg-stone-50"
            )}
          >
            {o.label}
          </button>
        );
      })}
      {short && (
        <button
          type="button"
          onClick={() => setShowAll(true)}
          className="min-h-[44px] px-2 text-sm font-semibold text-rose-700"
        >
          Show all {options.length}
        </button>
      )}
    </div>
  );
}

type ProfileFiltersProps = {
  targetType: TargetType;
  items: FilterItem[];
  onChange: (items: FilterItem[]) => void;
  // Phone only: the panel covers the screen, so it needs a way out.
  onClose: () => void;
  closeLabel: string;
};

export function ProfileFilters({
  targetType,
  items,
  onChange,
  onClose,
  closeLabel,
}: ProfileFiltersProps) {
  const [picking, setPicking] = useState(false);
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const patch = (key: string, changes: Partial<FilterItem>) =>
    onChange(items.map((i) => (i.key === key ? { ...i, ...changes } : i)));

  const add = (key: string) => {
    onChange([...items, newFilterItem(key)]);
    setOpenKey(key);
    setPicking(false);
    setQuery("");
  };

  if (picking) {
    const q = query.trim().toLowerCase();
    const sections = sectionsFor(targetType)
      .map((s) => ({
        title: s.title,
        fields: s.fields.filter((f) => {
          if (items.some((i) => i.key === f.key)) return false;
          if (!q) return true;
          const words = [f.label, ...(f.options?.(targetType) ?? []).map((o) => o.label)];
          return words.join(" ").toLowerCase().includes(q);
        }),
      }))
      .filter((s) => s.fields.length > 0);

    return (
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex items-center justify-between py-3 pl-4 pr-2">
          <h2 className="text-2xl font-bold">Add a filter</h2>
          <button
            type="button"
            aria-label="Back to your list"
            onClick={() => {
              setPicking(false);
              setQuery("");
            }}
            className={iconButton}
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <label className="mx-4 mb-3 flex h-11 items-center gap-2 rounded-xl bg-stone-100 px-3 focus-within:ring-2 focus-within:ring-rose-500">
          <Search className="h-4 w-4 text-stone-600" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Find a filter"
            placeholder="Find a filter, like homeschool"
            className="min-w-0 flex-1 bg-transparent text-base outline-none"
          />
        </label>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto border-t p-4">
          {sections.map((s) => (
            <div key={s.title}>
              <h3 className="mb-2 text-sm text-stone-600">{s.title}</h3>
              <div className="flex flex-wrap gap-2">
                {s.fields.map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => add(f.key)}
                    className={cn(chip, "border-stone-400 bg-white hover:bg-stone-50")}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
          {sections.length === 0 && (
            <p className="py-6 text-center text-stone-600">
              No filter by that name. Try a shorter word.
            </p>
          )}
        </div>
      </div>
    );
  }

  const row = (item: FilterItem) => {
    const label = getCriterion(item.key)?.label ?? item.key;
    const open = openKey === item.key;
    return (
      <div key={item.key} className="border-b border-stone-200">
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpenKey(open ? null : item.key)}
          className="min-h-[56px] w-full rounded-lg py-2.5 text-left leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500"
        >
          <span className="block font-semibold">{label}</span>
          <span className="block break-words text-rose-800">
            {isItemSet(item) || open ? describeItem(item, targetType) : "Tap to choose"}
          </span>
        </button>

        {open && (
          <div className="pb-4 pt-1">
            <div className="mb-3 flex rounded-xl bg-stone-100 p-1">
              {[true, false].map((must) => (
                <button
                  key={String(must)}
                  type="button"
                  aria-pressed={item.must === must}
                  onClick={() => patch(item.key, { must })}
                  className={cn(
                    "min-h-[44px] flex-1 rounded-lg text-[15px] font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500",
                    item.must === must ? "bg-white text-rose-800 shadow-sm" : "text-stone-600"
                  )}
                >
                  {must ? "Must have" : "Nice to have"}
                </button>
              ))}
            </div>
            <ItemEditor item={item} targetType={targetType} onChange={(changes) => patch(item.key, changes)} />
            <div className="mt-3 flex justify-between">
              <button
                type="button"
                aria-label={`Remove ${label}`}
                onClick={() => onChange(items.filter((i) => i.key !== item.key))}
                className="min-h-[44px] pr-3 font-semibold text-rose-700"
              >
                Remove
              </button>
              <button type="button" onClick={() => setOpenKey(null)} className="min-h-[44px] rounded-xl bg-rose-700 px-5 font-semibold text-white hover:bg-rose-800">
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  // One flat list, so a filter that changes group keeps its place on screen.
  const group = (title: string, must: boolean) => {
    const rows = items.filter((i) => i.must === must);
    return rows.length ? [<h3 key={title} className="pt-4 text-lg font-bold first:pt-0">{title}</h3>, ...rows.map(row)] : [];
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex min-h-[44px] items-start justify-between gap-2 pb-3 pl-5 pr-3 pt-5">
        <div>
          <h2 className="text-xl font-bold">What matters to you?</h2>
          {items.length === 0 && <p className="text-stone-600">Add only what you care about.</p>}
        </div>
        {items.length > 0 ? (
          <button type="button" onClick={() => onChange([])} className="-my-2 min-h-[44px] shrink-0 px-2 text-[15px] font-semibold text-stone-600 hover:text-stone-900">
            Clear all
          </button>
        ) : (
          <button type="button" aria-label="Close filters" onClick={onClose} className={cn(iconButton, "-my-2 lg:hidden")}>
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5">
        {group("Must have", true)}
        {group("Nice to have", false)}
        <button
          type="button"
          onClick={() => setPicking(true)}
          className={cn("flex min-h-[50px] w-full items-center justify-center gap-1.5 rounded-xl border border-stone-400 font-semibold hover:bg-stone-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500", items.length > 0 && "mt-5")}
        >
          <Plus className="h-4 w-4" />
          Add a filter
        </button>
      </div>

      <div className="border-t p-4 lg:hidden">
        <button type="button" onClick={onClose} className="min-h-[50px] w-full rounded-xl bg-rose-700 text-lg font-semibold text-white">
          {closeLabel}
        </button>
      </div>
    </div>
  );
}
