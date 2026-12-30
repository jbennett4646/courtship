// Which questions the Settings page shows, for each kind of profile.
// Answer choices come from profileFilters, so Settings and Browse stay in step.

import { getCriterion, HEIGHT_OPTIONS, type Opt } from "@/lib/profileFilters";
import { careerPreference, type ProfileType } from "@/lib/profileRules";

export type SettingsField = {
  key: string; // the profile column
  label: string;
  kind: "text" | "number" | "long" | "choice" | "three";
  options?: Opt[];
  placeholder?: string;
};
export type SettingsSection = { id: string; name: string; fields: SettingsField[] };

const text = (key: string, label: string, placeholder?: string): SettingsField => ({ key, label, kind: "text", placeholder });
const number = (key: string, label: string, placeholder?: string): SettingsField => ({ key, label, kind: "number", placeholder });
const bio = (label: string, placeholder: string): SettingsField => ({ key: "bio", label, kind: "long", placeholder });

export const sectionsForProfile = (type: ProfileType): SettingsSection[] => {
  const options = (key: string) => getCriterion(key)?.options?.(type) ?? [];
  const choice = (key: string, label: string): SettingsField => ({ key, label, kind: "choice", options: options(key) });
  const three = (key: string, label: string): SettingsField => ({ key, label, kind: "three", options: options(key) });

  if (type === "patriarch") {
    return [
      {
        id: "family",
        name: "Your family",
        fields: [
          text("first_name", "First name"),
          text("last_name", "Family name"),
          text("location", "Location", "City, State"),
          text("church", "Church"),
          choice("denomination", "Denomination"),
          bio("About your family", "Your family's values, legacy or heritage"),
        ],
      },
      {
        id: "daughter",
        name: "Your daughter",
        fields: [
          number("age", "Age"),
          choice("race", "Race"),
          choice("hair_color", "Hair color"),
          choice("eye_color", "Eye color"),
          choice("college_education", "College"),
          three("traditional_values", "Top 3 values"),
          three("skills", "Top 3 skills"),
          three("interests", "Top 3 interests"),
        ],
      },
      {
        id: "suitor",
        name: "Suitor and marriage",
        fields: [
          choice("desired_qualities", "Qualities you want in a suitor"),
          choice("preferred_age_range", "Suitor's age"),
          {
            ...choice("career_preference", "Suitor's career"),
            options: options("career_preference").map((o) => ({ ...o, value: careerPreference(o.value) })),
          },
          choice("education_preference", "Suitor's education"),
          choice("denomination_preference", "Suitor's denomination"),
          choice("courtship_involvement", "Your part in the courtship"),
          choice("dowry", "Dowry"),
        ],
      },
    ];
  }

  const lady = type === "lady";
  return [
    {
      id: "about",
      name: "About you",
      fields: [
        text("first_name", "First name"),
        text("last_name", "Last name"),
        number("age", "Age"),
        text("location", "Location", "City, State"),
        { key: "height", label: "Height", kind: "choice", options: HEIGHT_OPTIONS.map((h) => ({ value: h, label: h })) },
        choice("body_type", "Body type"),
        choice("hair_color", "Hair color"),
        choice("eye_color", "Eye color"),
        choice("race", "Race"),
        choice("distinctive_features", "Distinctive feature"),
        choice("college_education", "College"),
        ...(lady ? [] : [text("knight_career", "Career")]),
        bio("Bio", "A sentence or two about yourself"),
      ],
    },
    {
      id: "faith",
      name: "Faith and values",
      fields: [
        text("church", "Church"),
        choice("denomination", "Denomination"),
        choice("baptized", "Baptism"),
        choice("virtue_status", "Virtue"),
        ...(lady ? [choice("chastity_preference", "Chastity"), choice("modesty_importance", "Modesty")] : []),
        three("traditional_values", "Top 3 values"),
      ],
    },
    {
      id: "home",
      name: lady ? "Home and interests" : "Skills and interests",
      fields: [
        ...(lady
          ? [
              choice("enjoys_cooking_cleaning", "Cooking"),
              choice("homeschooling_preference", "Homeschooling"),
              choice("homemaker_importance", "Homemaking"),
              choice("provider_importance", "A husband who provides"),
              choice("wears_dresses", "Dresses and skirts"),
            ]
          : []),
        choice("pets", "Pets"),
        three("skills", "Top 3 skills"),
        three("interests", "Top 3 interests"),
      ],
    },
    {
      id: "habits",
      name: "Habits and health",
      fields: [
        choice("physical_appearance_importance", "Fitness and appearance"),
        choice("alcohol_consumption", "Alcohol"),
        choice("smoking_status", "Smoking"),
        choice("drug_usage", "Drug use"),
        choice("tattoos", "Tattoos"),
        choice("piercings", "Piercings"),
        lady ? choice("pregnancy", "Pregnancy history") : choice("pornography_consumption", "Pornography"),
      ],
    },
    {
      id: "family",
      name: "Family",
      fields: [
        choice("father_relationship", "Your father"),
        choice("mother_relationship", "Your mother"),
        number("brothers_count", "Brothers", "0 if none"),
        number("sisters_count", "Sisters", "0 if none"),
        number("sons_count", "Sons", "0 if none"),
        number("daughters_count", "Daughters", "0 if none"),
        choice("family_goals", "Family you hope for"),
        ...(lady ? [choice("daycare_preference", "Daycare")] : []),
      ],
    },
    {
      id: "marriage",
      name: "Marriage",
      fields: [
        choice("wedding_ceremony_preference", "Wedding"),
        choice("wife_lastname_preference", "Last name"),
        choice("marital_headship", "Leading the home"),
        choice("work_preference", lady ? "Working outside the home" : "Wife working outside the home"),
        choice("divorce_beliefs", "Divorce"),
      ],
    },
  ];
};

// The founder isn't looking for a match, so there is no daughter or suitor.
const FOUNDER_KEYS = ["first_name", "last_name", "location", "church", "denomination", "bio"];
export const sectionsFor = (profile: any): SettingsSection[] =>
  profile.founder
    ? [{ id: "about", name: "About you", fields: sectionsForProfile("patriarch")[0].fields.filter((f) => FOUNDER_KEYS.includes(f.key)).map((f) => (f.key === "bio" ? bio("About you", "Who you are and why you built this") : f)) }]
    : sectionsForProfile(profile.type);

export const isBlank = (v: unknown): boolean => v === null || v === undefined || String(v).trim() === "" || (Array.isArray(v) && v.length === 0);

// How far along a profile is. It stays hidden until every question is answered
// and it has a photo. The database decides (see 20270101_founder_and_complete_profiles.sql).
export const progressOf = (profile: any): { left: number; percent: number } => {
  const keys = ["profile_image", ...sectionsForProfile(profile.type).flatMap((s) => s.fields.map((f) => f.key))];
  const left = keys.filter((key) => isBlank(profile[key])).length;
  // Never says 100% while something is missing.
  return { left, percent: Math.min(left ? 99 : 100, Math.round(((keys.length - left) / keys.length) * 100)) };
};

// The short wording for a stored answer, for the profile preview.
export const shortAnswer = (type: ProfileType, key: string, value?: string | null): string =>
  (value && getCriterion(key)?.options?.(type).find((o) => o.value === value)?.label) || value || "";
