const startOfDay = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

const daysAgo = (d: Date, now: Date) =>
  Math.round((startOfDay(now) - startOfDay(d)) / 86400000);

export const timeLabel = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

const calendarDate = (d: Date, now: Date, month: "short" | "long") =>
  d.toLocaleDateString("en-US", {
    month,
    day: "numeric",
    ...(d.getFullYear() !== now.getFullYear() && { year: "numeric" as const }),
  });

// Divider between days in a conversation: Today, Yesterday, Friday, December 12
export const dayLabel = (iso: string, now = new Date()) => {
  const d = new Date(iso);
  const days = daysAgo(d, now);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return d.toLocaleDateString("en-US", { weekday: "long" });
  return calendarDate(d, now, "long");
};

// Compact stamp in the inbox: 4:12 PM, Yesterday, Fri, Dec 12
export const inboxLabel = (iso: string, now = new Date()) => {
  const d = new Date(iso);
  const days = daysAgo(d, now);
  if (days <= 0) return timeLabel(iso);
  if (days === 1) return "Yesterday";
  if (days < 7) return d.toLocaleDateString("en-US", { weekday: "short" });
  return calendarDate(d, now, "short");
};
