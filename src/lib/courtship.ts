// Pledges, favors and blessings, keepsakes and declared courtships.
// The database enforces the rules (see 20261228_add_courtship_steps.sql); this
// file holds the shapes and the words.

import type { ProfileType } from "@/lib/profileRules";

export type GestureKind = "pledge" | "favor" | "blessing" | "invitation";

export type Gesture = {
  id: string;
  sender_id: string;
  recipient_id: string;
  kind: GestureKind;
  reasons: string[];
  note: string;
  status: "waiting" | "accepted" | "declined" | "closed";
  created_at: string;
};

export type Courtship = {
  id: string;
  proposer_id: string;
  partner_id: string;
  status: "proposed" | "active" | "declined" | "ended" | "closed";
  created_at: string;
  began_at: string | null;
  ended_at: string | null;
  ended_by: string | null;
};

export const MOST_WAITING = 3;

export const REASONS = ["Faith", "Values", "Family goals", "Interests", "Skills", "What you wrote"];

type Named = { type?: ProfileType; first_name?: string | null; last_name?: string | null } | null | undefined;

// "Sir Tim", "Lady Sara", "Mr. Bennett"
export const titled = (p: Named): string => {
  if (!p) return "Someone";
  if (p.type === "patriarch") return `Mr. ${p.last_name ?? ""}`.trim();
  return `${p.type === "lady" ? "Lady" : "Sir"} ${p.first_name ?? ""}`.trim();
};

// What I would send this person, if anything.
export const kindFor = (me?: ProfileType | null, them?: ProfileType | null): GestureKind | null =>
  me === "knight" && them === "lady" ? "pledge" : me === "knight" && them === "patriarch" ? "blessing" : me === "lady" && them === "knight" ? "favor" : me === "patriarch" && them === "knight" ? "invitation" : null;

type Words = {
  send: string; // the button, and the title of the window it opens
  about: (who: string) => string;
  sent: (who: string) => string;
  received: (who: string) => string;
  accept: string; // the other person's yes
  accepted: (who: string) => string; // what the sender then reads
};

export const WORDS: Record<GestureKind, Words> = {
  pledge: {
    send: "Pledge your interest",
    about: (who) => `${who} will see your pledge and why you sent it. If she grants her favor, you can write to each other. It is not a promise to marry.`,
    sent: (who) => `Your pledge is waiting for ${who}`,
    received: (who) => `${who} has pledged his interest`,
    accept: "Grant your favor",
    accepted: (who) => `${who} has granted you her favor`,
  },
  favor: {
    send: "Send your favor",
    about: (who) => `${who} will see your favor and why you sent it. If he makes his pledge, you can write to each other. It is not a promise to marry.`,
    sent: (who) => `Your favor is waiting for ${who}`,
    received: (who) => `${who} has sent you her favor`,
    accept: "Make your pledge",
    accepted: (who) => `${who} has made you his pledge`,
  },
  blessing: {
    send: "Ask for his blessing",
    about: (who) => `Introduce yourself to ${who}. Ask for his blessing to get to know his daughter.`,
    sent: (who) => `Your request is waiting for ${who}`,
    received: (who) => `${who} asks for your blessing`,
    accept: "Give your blessing",
    accepted: (who) => `${who} has given you his blessing`,
  },
  invitation: {
    send: "Invite him to call",
    about: (who) => `${who} will see your invitation and why you sent it. If he accepts, you can write to each other.`,
    sent: (who) => `Your invitation is waiting for ${who}`,
    received: (who) => `${who} invites you to call`,
    accept: "Accept his invitation",
    accepted: (who) => `${who} has accepted your invitation`,
  },
};

// The plain word for one: "a pledge", "his request"
export const nounFor = (kind: GestureKind): string => (kind === "blessing" ? "request" : kind);

// "in a courtship with Lady Sara" / "... with Mr. Bennett's daughter"
export const courtingWith = (p: Named): string => (p?.type === "patriarch" ? `${titled(p)}'s daughter` : titled(p));

export const dayText = (iso?: string | null): string =>
  iso ? new Date(iso).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" }) : "";
