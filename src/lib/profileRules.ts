// Shared checks for the signup questionnaires and the Settings page.

export type ProfileType = "knight" | "lady" | "patriarch";

export const MIN_AGE = 18;
export const MAX_AGE = 100;

const NAMES: [string, string][] = [
  ["first_name", "First name"],
  ["last_name", "Last name"],
];
const BASICS: [string, string][] = [
  ["race", "Race"],
  ["age", "Age"],
  ["location", "Location"],
  ["church", "Church"],
  ["denomination", "Denomination"],
];

// Questions that must be answered to join, in the words shown to the person.
const REQUIRED: Record<ProfileType, [string, string][]> = {
  knight: [
    ...NAMES,
    ...BASICS,
    ["height", "Height"],
    ["knight_career", "Career"],
    ["baptized", "Baptism"],
    ["virtue_status", "Virtue"],
    ["physical_appearance_importance", "Physical appearance"],
    ["piercings", "Piercings"],
    ["pornography_consumption", "Pornography"],
    ["marital_headship", "Marital headship"],
    ["work_preference", "Wife working outside the home"],
  ],
  lady: [
    ...NAMES,
    ...BASICS,
    ["wears_dresses", "Dresses and skirts"],
    ["physical_appearance_importance", "Physical appearance"],
    ["homemaker_importance", "Being a homemaker"],
    ["homeschooling_preference", "Homeschooling"],
    ["baptized", "Baptism"],
    ["marital_headship", "Marital headship"],
    ["work_preference", "Working outside the home"],
    ["daycare_preference", "Daycare"],
    ["chastity_preference", "Chastity"],
  ],
  patriarch: [
    ["first_name", "Patriarch name"],
    ["last_name", "Family name"],
    ["location", "Location"],
    ["church", "Church"],
    ["denomination", "Denomination"],
    ["race", "Daughter's race"],
    ["age", "Daughter's age"],
    ["hair_color", "Daughter's hair color"],
    ["eye_color", "Daughter's eye color"],
    ["college_education", "Daughter's college education"],
    ["profile_image", "Profile image"],
  ],
};

const isBlank = (v: unknown) =>
  v === undefined || v === null || String(v).trim() === "";

export const missingAnswers = (type: ProfileType, data: any): string[] =>
  REQUIRED[type].filter(([key]) => isBlank(data?.[key])).map(([, label]) => label);

// Null when the age is fine, otherwise what to tell the person.
export const ageProblem = (age: unknown): string | null => {
  const n = Number(age);
  if (!isBlank(age) && Number.isInteger(n) && n >= MIN_AGE && n <= MAX_AGE) return null;
  return `Age must be a whole number from ${MIN_AGE} to ${MAX_AGE}.`;
};

const COUNTS = ["brothers_count", "sisters_count", "sons_count", "daughters_count"];

export const countProblem = (data: any): string | null =>
  COUNTS.some((key) => {
    const v = data?.[key];
    return !isBlank(v) && !(Number.isInteger(Number(v)) && Number(v) >= 0 && Number(v) <= 100);
  })
    ? "Numbers of siblings and children must be whole numbers, 0 or more."
    : null;

// The database accepts a number or nothing in these columns, and only a fixed
// set of answers (or nothing) in the choice columns. A blank string is refused.
const CHOICES = [
  "race", "denomination", "body_type", "eye_color", "distinctive_features",
  "hair_color", "alcohol_consumption", "piercings", "virtue_status",
  "drug_usage", "tattoos", "pornography_consumption", "smoking_status",
  "chastity_preference",
];

// Turns form values into what the database accepts. Unanswered stays
// unanswered: never fill in an answer the person didn't give.
export const cleanProfile = (data: any): any => {
  const clean: any = {};
  Object.entries(data).forEach(([key, value]) => {
    if (key === "age" || COUNTS.includes(key)) {
      clean[key] = isBlank(value) || Number.isNaN(Number(value)) ? null : Number(value);
    } else if (CHOICES.includes(key)) {
      clean[key] = isBlank(value) ? null : value;
    } else {
      clean[key] = value === undefined ? null : value;
    }
  });
  return clean;
};

// Signup and Settings once saved this answer with different wording.
export const careerPreference = (v?: string | null) =>
  (v ?? "").replace(" (e.g., law, medicine, finance)", "");
