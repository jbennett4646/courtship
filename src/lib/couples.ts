// Couples in the Marriage Ledger, oldest first. Each lights one pane of the
// window. They ask to join at /marriage-ledger/share and the owner approves them.

export type Picture = "rings" | "castle" | "heart" | "tree" | "cross";
export type Glass = "rose" | "blue" | "gold" | "green";

export type Couple = {
  husband: string; // first names
  wife: string;
  last_name: string;
  married: string; // "June 2027"
  picture: Picture;
  glass: Glass;
  story: string; // a blank line starts a new paragraph
  photo?: string | null;
};

// Made-up couples for looking at the page. Shown only at
// /marriage-ledger?sample, and never on courtingly.love.
export const SAMPLES: Couple[] = [
  { husband: "Thomas", wife: "Abigail", last_name: "Lane", married: "a sample date", picture: "rings", glass: "rose", story: "This is a sample couple. Their story would go here: how they met, how they courted, and what they would tell someone still waiting.\n\nIt can run to a few paragraphs." },
  { husband: "Henry", wife: "Clara", last_name: "Shaw", married: "a sample date", picture: "castle", glass: "blue", story: "This is a sample couple. Their story would go here." },
  { husband: "James", wife: "Hannah", last_name: "Carter", married: "a sample date", picture: "tree", glass: "green", story: "This is a sample couple. Their story would go here." },
  { husband: "Christopher", wife: "Ruth", last_name: "Blankenship", married: "a sample date", picture: "heart", glass: "gold", story: "This is a sample couple, with a long name to show that it fits." },
];

// "Thomas & Abigail Lane"
export const coupleName = (c: Pick<Couple, "husband" | "wife" | "last_name">) => `${c.husband} & ${c.wife} ${c.last_name}`;
