export type Reason = "inappropriate" | "dishonest" | "money" | "harassment" | "other";

export const REPORT_REASONS: { key: Reason; name: string }[] = [
  { key: "inappropriate", name: "Inappropriate or immoral" },
  { key: "dishonest", name: "Dishonest or a fake profile" },
  { key: "money", name: "Asked for money" },
  { key: "harassment", name: "Harassing or threatening" },
  { key: "other", name: "Something else" },
];

export const reasonName = (key: string) => REPORT_REASONS.find((r) => r.key === key)?.name ?? key;

export type Decision = "dismissed" | "warned" | "paused" | "banned";

export type Report = {
  id: string;
  reporter_id: string | null;
  reported_id: string | null; // null once they've deleted their account
  reason: Reason;
  note: string;
  evidence: {
    messages: { theirs: boolean; text: string; at: string; picked: boolean | null }[];
    reported: any;
    reporter: any;
  };
  status: "open" | Decision;
  created_at: string;
  decided_at: string | null;
  state: "good" | "paused" | "banned";
  earlier: number;
  by_reporter: number;
  joined: string | null;
};
