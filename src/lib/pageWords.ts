import { FAQ } from "@/lib/faq";
import { PRIVACY } from "@/lib/privacy";

// The words the owner can change at his desk. Site pages keep their original
// words here. What he saves is stored in the database and replaces them.
export type Item = { heading: string; text: string; write?: boolean }; // write: ends with the "Write to me" button
export type Words = { fields: Record<string, string>; items: Item[] };
type Field = { key: string; label: string; hint?: string; long?: boolean; max: number; optional?: boolean };
export type PageSetup = {
  name: string;
  about: string;
  path: string;
  owner?: boolean; // his own pages, which can be switched off
  care?: string; // shown above the words
  groups: { title?: string; fields: Field[] }[];
  items?: { title: string; hint: string; one: string; heading: string; text: string };
  original?: Words;
};

const PARAGRAPHS = "Leave an empty line to start a new paragraph.";
const STORY = {
  groups: [{ fields: [
    { key: "title", label: "Greeting", max: 80 },
    { key: "lead", label: "Introduction", long: true, max: 1000 },
    { key: "band", label: "Line in the red band", hint: "Leave it empty to hide the band.", long: true, max: 200, optional: true },
  ] }],
  items: { title: "Parts of the page", hint: PARAGRAPHS, one: "part", heading: "Heading", text: "Words" },
};

export const PAGES: Record<string, PageSetup> = {
  home: {
    name: "Homepage",
    about: "Greeting, mission, reasons and buttons",
    path: "/",
    groups: [
      { title: "Top of the page", fields: [
        { key: "heading", label: "Big heading", long: true, max: 120 },
        { key: "line", label: "Line under it", long: true, max: 300 },
        { key: "button", label: "Button", max: 40 },
      ] },
      { title: "Your mission", fields: [
        { key: "missionHeading", label: "Heading", max: 80 },
        { key: "mission", label: "Words", hint: `${PARAGRAPHS} The first one is larger.`, long: true, max: 6000 },
      ] },
      { title: "The three reasons", fields: [
        { key: "reasonsHeading", label: "Heading", max: 80 },
        { key: "reason1", label: "First reason", max: 60 },
        { key: "reason1Text", label: "About the first", long: true, max: 300 },
        { key: "reason2", label: "Second reason", max: 60 },
        { key: "reason2Text", label: "About the second", long: true, max: 300 },
        { key: "reason3", label: "Third reason", max: 60 },
        { key: "reason3Text", label: "About the third", long: true, max: 300 },
      ] },
      { title: "End of the page", fields: [
        { key: "closingHeading", label: "Heading", long: true, max: 120 },
        { key: "closing", label: "Words", long: true, max: 400 },
        { key: "closingButton", label: "Button", max: 40 },
      ] },
    ],
    original: {
      fields: {
        heading: "Reviving courtship, one connection at a time",
        line: "Experience a return to traditional values and meaningful connections in the modern age",
        button: "Begin Thy Journey",
        missionHeading: "Our Sacred Mission",
        mission: `At Courtingly, we are dedicated to restoring the sacred covenant of marriage and embracing the timeless virtues of courtship, hierarchy, and family legacy. Rooted in Christendom and guided by faith, our mission is to offer an alternative to the fleeting, superficial connections of modern dating platforms.

In a world saturated with apps that reduce relationships to fleeting sexual encounters and empower ideologies that undermine biblical roles, Courtingly stands as a beacon of tradition and intentionality. We honor God's divine design—Christ as the head of man, man as the head of woman, and the family as the foundation of a thriving society.

Our platform is a place where Christians across denominations can reconnect with the values of faith, family, and fidelity. By blending modern technology with the principles of arranged marriages and guided courtship, we aim to foster unions that reflect God's will—relationships built on love, virtue, and shared purpose under the guidance of wise elders and patriarchs.

At Courtingly, we reject the chaos of hookup culture and feminist distortions, offering instead a return to the honor, dignity, and intentionality that only traditional marriage can provide. Together, we are building a legacy of strong, Christ-centered families for future generations.`,
        reasonsHeading: "Why Choose Our Realm?",
        reason1: "Traditional Values",
        reason1Text: "Embrace the timeless principles of courtship and honor in relationships",
        reason2: "Guided Journey",
        reason2Text: "Navigate the path to love with purpose and dignity",
        reason3: "Meaningful Connections",
        reason3Text: "Find partners who share your commitment to traditional relationship values",
        closingHeading: "Reclaim God's Design for Marriage",
        closing: "Join those who honor Christ, family, community, and nation by embracing traditional relationships and family leadership.",
        closingButton: "Answer the Call of Your Station",
      },
      items: [],
    },
  },
  faq: {
    name: "Questions and answers",
    about: "Every question on the FAQ page",
    path: "/faq",
    care: "Some answers explain how the site works. If you change a rule here, the site won't change with it, so tell Claude too.",
    groups: [],
    items: { title: "Questions", hint: `${PARAGRAPHS} Start lines with 1. and 2. for steps.`, one: "question", heading: "Question", text: "Answer" },
    original: {
      fields: {},
      items: FAQ.map((q) => ({
        heading: q.question,
        text: q.answer.map((a) => [a.text, ...(a.steps ?? []).map((s, i) => `${i + 1}. ${s}`)].join("\n")).join("\n\n"),
      })),
    },
  },
  ledger: {
    name: "Marriage Ledger",
    about: "Heading, invitation and button",
    path: "/marriage-ledger",
    groups: [{ fields: [
      { key: "heading", label: "Heading", max: 60 },
      { key: "line", label: "Line under it", long: true, max: 200 },
      { key: "first", label: "Invitation before anyone has joined", long: true, max: 400 },
      { key: "invite", label: "Invitation once couples are showing", long: true, max: 400 },
      { key: "button", label: "Button", max: 40 },
    ] }],
    original: {
      fields: {
        heading: "Marriage Ledger",
        line: "Every couple who meets here and marries lights a pane in the window.",
        first: "Did you meet your husband or wife on Courtingly? Be the first to light a pane, and tell others how God brought you together.",
        invite: "Tap a lit pane to read their story. If you met your husband or wife on Courtingly, we would love to add yours.",
        button: "Light your pane",
      },
      items: [],
    },
  },
  "family-gift": { name: "Help for new families", about: "The yearly gift", path: "/family-gift", owner: true, ...STORY },
  give: {
    name: "Giving page",
    about: "Asks for gifts for new families",
    path: "/give",
    owner: true,
    care: "This page makes promises about people's money. If you change where gifts go, make sure it stays true.",
    groups: [{ fields: [
      { key: "title", label: "Big heading", max: 60 },
      { key: "lead", label: "Line under it", long: true, max: 400 },
    ] }],
    items: STORY.items,
  },
  founder: { name: "My story", about: "Your founder page", path: "/founder", owner: true, ...STORY },
  privacy: {
    name: "Privacy policy",
    about: "Promises to your members",
    path: "/privacy-policy",
    care: "These are promises to your members. Only change them if what the site does has changed, and update the date.",
    groups: [{ fields: [
      { key: "updated", label: "Date line", max: 60 },
      { key: "intro", label: "Introduction", long: true, max: 1000 },
      { key: "closing", label: "Last line", long: true, max: 300 },
    ] }],
    items: { title: "Sections", hint: `${PARAGRAPHS} Start a line with - for a bullet, and put **stars** around bold words.`, one: "section", heading: "Heading", text: "Words" },
    original: {
      fields: { updated: PRIVACY.updated, intro: PRIVACY.intro, closing: PRIVACY.closing },
      items: PRIVACY.sections,
    },
  },
};

// What to show: the saved words, with the original for anything missing.
export const wordsOf = (page: string, saved?: Partial<Words> | null): Words => {
  const original = PAGES[page].original!;
  return { fields: { ...original.fields, ...(saved?.fields ?? {}) }, items: saved?.items?.length ? saved.items : original.items };
};
export const paragraphs = (text: string) => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
