// What Browse shows about a person: short facts for a card, and every answer
// they've given for the full profile.

import { describeItem, getCriterion, isItemSet, matchesItem, type FilterItem } from "@/lib/profileFilters";
import type { ProfileType } from "@/lib/profileRules";
import { countText } from "@/lib/profileText";
import { sectionsForProfile, shortAnswer } from "@/lib/settingsFields";

const isBlank = (v: unknown) => v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0);
const list = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : isBlank(v) ? [] : [String(v)]);

// "Large family (4+ children)" -> "4+ children"
const familySize = (v?: string | null) => v?.match(/\((.+)\)/)?.[1] ?? v ?? "";

export type Fact = { text: string; match: boolean };

// Some answers only appear on a profile when they are one of these. The person
// still sees all of their own answers in Settings.
const SHOWN_ONLY_IF: Record<string, (v: string) => boolean> = {
  distinctive_features: (v) => v !== "None in particular",
  baptized: (v) => v === "I have been baptized",
  virtue_status: (v) => v === "My virtue is unclaimed",
  chastity_preference: (v) => v === "Committed to chastity until marriage",
  modesty_importance: (v) => v === "Modesty is central to my clothing choices",
  wears_dresses: (v) => v === "I like wearing dresses and skirts",
  enjoys_cooking_cleaning: (v) => v !== "I don't like cooking and preparing meals",
  pregnancy: (v) => v.includes("Never"),
  homeschooling_preference: (v) => v !== "Not comfortable homeschooling our children",
  provider_importance: (v) => v === "I value having a provider for our family",
  homemaker_importance: (v) => v === "I value being a homemaker and caring for our family",
};

// The few things worth knowing at a glance. Nice to haves the person meets
// come first, even when they're about something a card wouldn't usually show.
export const cardFacts = (profile: any, items: FilterItem[], max = 4): Fact[] => {
  const type: ProfileType = profile.type;
  const facts: Fact[] = items
    .filter((i) => !i.must && isItemSet(i) && matchesItem(profile, i))
    .filter((i) => SHOWN_ONLY_IF[i.key]?.(String(profile[i.key])) ?? true)
    .flatMap((i): string[] => {
      const c = getCriterion(i.key);
      const value = profile[i.key];
      if (i.key === "age" || i.key === "location") return []; // already on the card
      if (i.key === "family_goals") return [familySize(value)];
      if (Array.isArray(value)) return value.filter((v) => i.values.includes(v));
      if (["height", "denomination", "church", "race", "knight_career", "body_type", "distinctive_features"].includes(i.key)) return [String(value)];
      if (i.key === "pets") return [shortAnswer(type, "pets", value)];
      const answer = c?.kind === "count" ? describeItem(i, type) : shortAnswer(type, i.key, value);
      return [`${c?.label}: ${answer}`];
    })
    .map((text) => ({ text, match: true }));

  const usual = [
    profile.denomination,
    ...(type === "patriarch" ? [] : [type === "knight" ? profile.knight_career : null, familySize(profile.family_goals), profile.height]),
    ...list(profile.interests),
    ...list(profile.skills),
  ];
  usual.filter(Boolean).forEach((text) => facts.push({ text, match: false }));

  return facts.filter((f, i, all) => all.findIndex((x) => x.text === f.text) === i).slice(0, max);
};

export type Asked = { label: string; wanted: string; met: boolean; blank: boolean };

// The person's answers next to what was asked for.
export const askedFor = (profile: any, items: FilterItem[]): Asked[] =>
  items.filter(isItemSet).map((i) => {
    const c = getCriterion(i.key);
    return {
      label: c?.label ?? i.key,
      wanted: describeItem(i, profile.type),
      met: matchesItem(profile, i),
      // Never said for answers a profile may leave out: telling "blank" from
      // "left out" would give the answer away.
      blank: !SHOWN_ONLY_IF[i.key] && (c?.counts ?? [i.key]).every((key) => isBlank(profile[key])),
    };
  });

// Shown at the top of the profile, or joined into one line below.
const ELSEWHERE = ["first_name", "last_name", "age", "location", "bio", "church", "brothers_count", "sisters_count", "sons_count", "daughters_count"];

const SECTION_NAMES: Record<string, string> = { about: "Looks and work", family: "Family", daughter: "Daughter" };
const LABELS: Record<string, string> = { wife_lastname_preference: "Last name", physical_appearance_importance: "Fitness and appearance", preferred_age_range: "Suitor's age" };

export type AnswerSection = { name: string; answers: { label: string; value: string }[] };

// Every answer the person has given, grouped. Unanswered questions are left out.
export const profileSections = (profile: any): AnswerSection[] => {
  const type: ProfileType = profile.type;
  return sectionsForProfile(type)
    .map((section) => {
      const answers = section.fields
        .filter((f) => !ELSEWHERE.includes(f.key) && !isBlank(profile[f.key]))
        .filter((f) => SHOWN_ONLY_IF[f.key]?.(String(profile[f.key])) ?? true)
        .map((f) => ({
          label: LABELS[f.key] ?? getCriterion(f.key)?.label ?? f.label,
          value: list(profile[f.key]).map((v) => shortAnswer(type, f.key, v)).join(", "),
        }));

      if (section.fields.some((f) => f.key === "church") && profile.church) answers.unshift({ label: "Church", value: profile.church });
      if (section.id === "family" && type !== "patriarch") {
        const add = (label: string, ...counts: Parameters<typeof countText>) => {
          if (counts.some(([n]) => !isBlank(n))) answers.push({ label, value: countText(...counts) });
        };
        add("Siblings", [profile.brothers_count, "brother"], [profile.sisters_count, "sister"]);
        add("Children", [profile.sons_count, "son"], [profile.daughters_count, "daughter"]);
      }
      return { name: SECTION_NAMES[section.id] ?? section.name, answers };
    })
    .filter((s) => s.answers.length > 0);
};
