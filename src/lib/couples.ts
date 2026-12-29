// Couples in the Marriage Ledger, oldest first. Each lights one pane of the
// window. Only add a couple once both have agreed to have their names shown.

export type Picture = "rings" | "castle" | "heart" | "tree" | "cross";
export type Glass = "rose" | "blue" | "gold" | "green";

export type Couple = {
  wife: string; // full names, as they'd like them shown
  husband: string;
  married: string; // "June 2027"
  picture: Picture;
  glass: Glass;
  story: string; // a blank line starts a new paragraph
};

export const COUPLES: Couple[] = [];

// Made-up couples for looking at the page. Shown only at
// /marriage-ledger?sample, and never on courtingly.love.
export const SAMPLES: Couple[] = [
  { wife: "Abigail Reed", husband: "Thomas Lane", married: "a sample date", picture: "rings", glass: "rose", story: "This is a sample couple. Their story would go here: how they met, how they courted, and what they would tell someone still waiting.\n\nIt can run to a few paragraphs." },
  { wife: "Clara Boone", husband: "Henry Shaw", married: "a sample date", picture: "castle", glass: "blue", story: "This is a sample couple. Their story would go here." },
  { wife: "Hannah Moore", husband: "James Carter", married: "a sample date", picture: "tree", glass: "green", story: "This is a sample couple. Their story would go here." },
  { wife: "Ruth Hale", husband: "Christopher Blankenship", married: "a sample date", picture: "heart", glass: "gold", story: "This is a sample couple, with a long name to show that it fits." },
];
