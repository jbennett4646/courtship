// Everything the Browse filters know: which criteria exist, what counts as a
// match, and how people are ranked. The UI lives in components/ProfileFilters.

import { careerPreference } from "@/lib/profileRules";

export type TargetType = "knight" | "lady" | "patriarch";

// An option: `value` is the exact string stored on the profile; `label` is the
// (often shorter) text shown in the UI.
export type Opt = { value: string; label: string };
const opt = (value: string, label?: string): Opt => ({
  value,
  label: label ?? value,
});

// ---------------------------------------------------------------------------
// Option lists. These mirror the exact strings used in the join questionnaires
// so filtering matches what is actually stored on each profile.
// ---------------------------------------------------------------------------

const RACE_OPTIONS = ["White", "Black", "Hispanic", "Asian", "Mixed"];

// Heights ordered low -> high so the min/max range filter works by index.
export const HEIGHT_OPTIONS = [
  "Below 5'0",
  "5'0",
  "5'1",
  "5'2",
  "5'3",
  "5'4",
  "5'5",
  "5'6",
  "5'7",
  "5'8",
  "5'9",
  "5'10",
  "5'11",
  "6'0",
  "Above 6'0",
];

const KNIGHT_BODY_TYPES = [
  "Athletic and strong",
  "Broad-shouldered and fit",
  "Tall and athletic",
  "Average build",
  "Obese",
];
const LADY_BODY_TYPES = [
  "Graceful and feminine",
  "Petite and elegant",
  "Average build",
  "Obese",
];

const DENOMINATIONS = [
  "Baptist",
  "Catholic",
  "Lutheran",
  "Presbyterian",
  "Eastern Orthodox",
  "Pentecostal",
  "Non-Denominational",
  "Methodist",
];
const HAIR_COLORS = ["Black", "Brown", "Blonde", "Red", "Gray"];
const EYE_COLORS = ["Amber", "Blue", "Brown", "Gray", "Green", "Hazel"];

// Shared single-select option sets (identical strings across knight & lady).
const BAPTIZED = [
  opt("I have been baptized", "Baptized"),
  opt("I have not been baptized", "Not baptized"),
];
const VIRTUE = [
  opt("My virtue is unclaimed", "Unclaimed"),
  opt("My virtue has been claimed", "Claimed"),
];
const ALCOHOL = [
  opt("Never drank alcohol", "Never"),
  opt("Drank alcohol in the past", "In the past"),
  opt("Drink alcohol socially", "Socially"),
  opt("Drink alcohol regularly", "Regularly"),
];
const SMOKING = [
  opt("Never smoked cigarettes", "Never"),
  opt("Smoked cigarettes in the past", "In the past"),
  opt("Smoke cigarettes", "Currently"),
];
const DRUGS = [
  opt("Never used drugs", "Never"),
  opt("Used drugs in the past", "In the past"),
  opt("Use drugs occasionally", "Occasionally"),
  opt("Use drugs regularly", "Regularly"),
];
const TATTOOS = [
  opt("Yes, visible tattoos", "Visible"),
  opt("Yes, hidden tattoos", "Hidden"),
  opt("No tattoos", "None"),
];
const PIERCINGS = [
  opt("Ears pierced only", "Ears only"),
  opt("Multiple piercings", "Multiple"),
  opt("No piercings", "None"),
];
const APPEARANCE_IMPORTANCE = [
  opt("Physical appearance and fitness are top priorities for me", "Top priority"),
  opt("I value staying fit and healthy", "Values fitness"),
  opt(
    "Physical appearance and fitness are not major priorities in my life",
    "Not a priority"
  ),
];
const MARITAL_HEADSHIP = [
  opt(
    "I believe in God's ordained hierarchy: Christ as the head of man, man as the head of woman, and together submitting to Christ's will (1 Corinthians 11:3)",
    "Biblical hierarchy (male headship)"
  ),
  opt(
    "Partnership (husband and wife make decisions equally)",
    "Equal partnership"
  ),
  opt(
    "Matriarchal Leadership (wife as decision-maker)",
    "Matriarchal leadership"
  ),
];
const DIVORCE = [
  opt(
    "Marriage is eternal; divorce is only acceptable in cases of adultery",
    "Only for adultery"
  ),
  opt(
    "Divorce can be justified if the relationship is no longer fulfilling to me",
    "If unfulfilling"
  ),
];
const FAMILY_GOALS = [
  opt("Large family (4+ children)"),
  opt("Medium family (2-3 children)"),
  opt("Small family (1-2 children)"),
  opt("Open to God's plan"),
];
const WEDDING = [
  opt(
    "I intend to have a religious wedding ceremony in a church before God",
    "Religious ceremony"
  ),
  opt(
    "I prefer a civil ceremony without religious elements",
    "Civil ceremony"
  ),
];

const collegeOptions = (t: TargetType): Opt[] => {
  if (t === "patriarch") {
    return [
      opt("Yes, she has completed college", "Completed college"),
      opt("Yes, she is currently attending college", "Currently in college"),
      opt("No, but she plans to attend college", "Plans to attend"),
      opt("No, and she does not plan to attend college", "Not planning to"),
    ];
  }
  return [
    opt("Yes, I have completed college", "Completed college"),
    opt("Yes, I am currently attending college", "Currently in college"),
    opt("No, but I plan to attend college", "Plans to attend"),
    opt("No, and I do not plan to attend college", "Not planning to"),
  ];
};

const workPreferenceOptions = (t: TargetType): Opt[] => {
  if (t === "lady") {
    return [
      opt(
        "I believe a woman's primary calling is to care for her home and family, and I prefer not to work outside the home",
        "Prefers to stay home"
      ),
      opt(
        "I am open to working outside the home if it supports my family or husband's leadership",
        "Open to working"
      ),
      opt(
        "I believe women should have the freedom to pursue a career or work outside the home as they choose",
        "Wants freedom to work"
      ),
    ];
  }
  return [
    opt(
      "I believe a woman's primary calling is to care for her home and family, and I prefer my wife not to work outside the home",
      "Prefers wife at home"
    ),
    opt(
      "I am open to my wife working outside the home if it supports our family or my leadership",
      "Open to wife working"
    ),
    opt(
      "I believe women should have the freedom to pursue a career or work outside the home as they choose",
      "Supports wife's career"
    ),
  ];
};

const lastNameOptions = (t: TargetType): Opt[] => {
  if (t === "lady") {
    return [
      opt("I will take my husband's last name", "Will take his name"),
      opt(
        "I plan to hyphenate my last name with my husband's",
        "Plans to hyphenate"
      ),
    ];
  }
  return [
    opt("I expect my wife to take my last name", "Expects wife to take his name"),
    opt("I am open to hyphenation", "Open to hyphenation"),
  ];
};

// Lady-only domestic fields
const CHASTITY = [
  opt("Committed to chastity until marriage", "Chaste until marriage"),
  opt(
    "Sex can be appropriate when committed to marriage",
    "OK when committed"
  ),
];
const WEARS_DRESSES = [
  opt("I like wearing dresses and skirts", "Likes dresses/skirts"),
  opt("I don't like wearing dresses and skirts", "Doesn't like dresses"),
];
const MODESTY = [
  opt("Modesty is central to my clothing choices", "Central to dress"),
  opt(
    "Modesty doesn't significantly influence how I dress",
    "Not a focus"
  ),
];
const COOKING = [
  opt("I like cooking and preparing meals", "Enjoys cooking"),
  opt("I don't like cooking and preparing meals", "Doesn't enjoy cooking"),
  opt("I am willing to learn to cook and prepare meals", "Willing to learn"),
];
const HOMEMAKER = [
  opt(
    "I value being a homemaker and caring for our family",
    "Values homemaking"
  ),
  opt("I don't see myself in the homemaker role", "Not a homemaker"),
];
const PROVIDER = [
  opt("I value having a provider for our family", "Values a provider"),
  opt("I don't see a provider role as necessary", "Provider not necessary"),
];
const HOMESCHOOL = [
  opt("Very comfortable homeschooling our children", "Comfortable"),
  opt("Not comfortable homeschooling our children", "Not comfortable"),
  opt(
    "I'm willing to learn how to homeschool our children",
    "Willing to learn"
  ),
];
const PREGNANCY = [
  opt("Never intentionally ended a pregnancy", "No prior abortion"),
  opt("Have intentionally ended a pregnancy", "Has ended a pregnancy"),
];
const DAYCARE = [
  opt(
    "I won't use a daycare and I will personally care for my children at home, as this is a woman's primary calling, with trusted family members stepping in to assist occasionally as needed",
    "Will care for kids at home"
  ),
  opt(
    "I believe daycare can be used in moderation to balance my career, as long as my children's needs remain my top priority",
    "Open to daycare in moderation"
  ),
];

// Patriarch-only suitor / daughter preference fields
const DENOM_PREF = [
  opt("Alignment with our denomination is required", "Same denomination required"),
  opt(
    "Preferable, but other Christian denominations are acceptable",
    "Prefers same, flexible"
  ),
  opt("Denomination alignment is not a requirement", "No requirement"),
];
const PREFERRED_AGE = [opt("20-29 years old"), opt("30-35 years old")];
const CAREER_PREF = [
  opt(
    "Suitor must excel in a prestigious career (e.g., law, medicine, finance)",
    "Prestigious career"
  ),
  opt("A stable job or career is essential", "Stable career"),
  opt("A willingness to work hard and provide", "Hardworking provider"),
];
const EDUCATION_PREF = [
  opt("Advanced degree from a respected institution", "Advanced degree"),
  opt("College degree is preferred", "College preferred"),
  opt("No educational requirements", "No requirement"),
];
const DESIRED_QUALITIES = [
  opt(
    "Proven leadership, exceptional character, and the ability to fulfill the role of head of the household",
    "Proven leadership & character"
  ),
  opt(
    "Stable career, family-oriented, and tireless work ethic",
    "Stable career & work ethic"
  ),
  opt(
    "Respect for traditional values and commitment to biblical principles",
    "Traditional/biblical values"
  ),
];
const DOWRY = [
  opt(
    "A substantial dowry, including financial assets or land",
    "Substantial dowry"
  ),
  opt("Financial provisions will be included", "Some financial provisions"),
  opt("Dowry not included", "No dowry"),
];
const COURTSHIP = [
  opt(
    "Direct oversight and approval of every stage of the courtship, including the suitor's initial intentions, family background, and adherence to our family's values",
    "Direct oversight of every stage"
  ),
  opt(
    "Active involvement, including meetings with the suitor and his family",
    "Active involvement & meetings"
  ),
  opt(
    "Moderate involvement, with regular updates and discussions",
    "Moderate involvement & updates"
  ),
];

const asOpts = (vals: string[]): Opt[] => vals.map((v) => opt(v));

const KNIGHT_VALUES = [
  "Male leadership in household",
  "Protection of feminine virtue",
  "Provider for the family",
  "Defender of faith and home",
  "Upholding biblical hierarchy",
  "Honor through integrity",
  "Sacrificial love for wife and children",
  "Commitment to legacy",
  "Courage in decision-making",
  "Stewardship of resources",
  "Discipline and self-control",
  "Mentorship of sons",
  "Guidance of household in faith",
  "Dedication to hard work",
  "Strength through humility",
  "Responsibility for family's spiritual growth",
  "Fidelity in marriage",
  "Readiness to defend",
  "Respect for tradition",
  "Visionary leadership",
  "Respect for elders",
  "Accountability to God",
];

const LADY_VALUES = [
  "Chastity and purity",
  "Commitment to legacy building",
  "Community service",
  "Dedication to moral integrity",
  "Devotion to faith and family",
  "Diligence in household management",
  "Focus on raising children",
  "Family-centered lifestyle",
  "Graceful demeanor",
  "Homemaking as a vocation",
  "Hospitality",
  "Modest dress",
  "Nurturing and caregiving",
  "Obedience to biblical principles",
  "Quiet spirit",
  "Respect for hierarchy",
  "Sacrificial love",
  "Submission with faith",
  "Support for a husband's leadership",
  "Traditional marriage roles",
];

const KNIGHT_SKILLS = [
  "Leadership",
  "Strategic thinking",
  "Physical strength",
  "Craftsmanship",
  "Musical ability",
  "Public speaking",
  "Teaching",
  "Problem-solving",
  "Mentoring",
  "Athletic prowess",
];

const LADY_SKILLS = [
  "Animal Husbandry",
  "Basic Nursing Care",
  "Beekeeping",
  "Candle Making",
  "Caregiving for Elders",
  "Childcare",
  "Cooking and Baking",
  "Floral Arrangement",
  "Gardening and Cultivation",
  "Homemaking",
  "Homeschooling",
  "Household Budgeting",
  "Interior Decoration",
  "Pottery and Ceramics",
  "Preservation and Canning",
  "Quilting",
  "Sewing and Embroidery",
  "Singing",
  "Soap Making",
];

const KNIGHT_INTERESTS = [
  "Bible study",
  "Church ministry",
  "Outdoor activities",
  "Sports",
  "Reading",
  "Music",
  "Travel",
  "Community service",
  "Family activities",
  "Fitness",
];

const LADY_INTERESTS = [
  "Bible Study",
  "Coffee",
  "Cooking and Baking",
  "Dancing",
  "Family Traditions",
  "Gardening and Cultivation",
  "Home Decorating",
  "Homemaking",
  "Hosting Gatherings",
  "Journaling",
  "Motherhood",
  "Reading",
  "Seasonal Decorating",
  "Shopping",
  "Singing",
  "Tea",
];

const KNIGHT_FEATURES = [
  "Beard",
  "Chiseled jawline",
  "Broad shoulders",
  "Strong brow ridge",
  "Square chin",
  "Defined cheekbones",
  "Muscular build",
  "Veined forearms",
  "Tapered torso (v-shaped)",
  "6-pack",
  "Strong grip",
];

const LADY_FEATURES = [
  "Gentle smile",
  "Soft voice",
  "Clear skin",
  "Slender neckline",
  "Full lips",
  "Delicate hands",
  "Long legs",
  "Smooth contours",
];

const PETS = [
  opt("I don't have pets", "No pets"),
  opt("I have dogs", "Dogs"),
  opt("I have cats", "Cats"),
  opt("I have dogs and cats", "Dogs and cats"),
];
const COUNTS = [opt("0", "None"), opt("1-3", "1 to 3"), opt("4+", "4 or more")];

// ---------------------------------------------------------------------------
// Criteria
// ---------------------------------------------------------------------------

export type Criterion = {
  key: string; // the profile column, except for "count" criteria
  label: string;
  types: TargetType[]; // profile types this applies to
  kind?: "age" | "height" | "text" | "count"; // default: pick from options
  options?: (t: TargetType) => Opt[];
  counts?: string[]; // "count" only: the columns that are added together
  placeholder?: string;
};

const ALL: TargetType[] = ["knight", "lady", "patriarch"];
const KL: TargetType[] = ["knight", "lady"];

const SECTIONS: { title: string; fields: Criterion[] }[] = [
  {
    title: "Basics",
    fields: [
      { key: "age", label: "Age", types: ALL, kind: "age" },
      { key: "height", label: "Height", types: KL, kind: "height" },
      { key: "location", label: "Location", types: ALL, kind: "text", placeholder: "City or state" },
      { key: "race", label: "Race", types: ALL, options: () => asOpts(RACE_OPTIONS) },
    ],
  },
  {
    title: "Appearance",
    fields: [
      { key: "body_type", label: "Body type", types: KL, options: (t) => asOpts(t === "knight" ? KNIGHT_BODY_TYPES : LADY_BODY_TYPES) },
      { key: "hair_color", label: "Hair color", types: ALL, options: () => asOpts(HAIR_COLORS) },
      { key: "eye_color", label: "Eye color", types: ALL, options: () => asOpts(EYE_COLORS) },
      { key: "distinctive_features", label: "Distinctive feature", types: KL, options: (t) => asOpts([...(t === "knight" ? KNIGHT_FEATURES : LADY_FEATURES), "None in particular"]) },
    ],
  },
  {
    title: "Faith and values",
    fields: [
      { key: "denomination", label: "Denomination", types: ALL, options: () => asOpts(DENOMINATIONS) },
      { key: "church", label: "Church", types: ALL, kind: "text", placeholder: "Church name" },
      { key: "baptized", label: "Baptism", types: KL, options: () => BAPTIZED },
      { key: "virtue_status", label: "Virtue", types: KL, options: () => VIRTUE },
      { key: "chastity_preference", label: "Chastity", types: ["lady"], options: () => CHASTITY },
      { key: "modesty_importance", label: "Modesty", types: ["lady"], options: () => MODESTY },
      { key: "traditional_values", label: "Traditional values", types: ALL, options: (t) => asOpts(t === "knight" ? KNIGHT_VALUES : LADY_VALUES) },
    ],
  },
  {
    title: "Lifestyle",
    fields: [
      { key: "alcohol_consumption", label: "Alcohol", types: KL, options: () => ALCOHOL },
      { key: "smoking_status", label: "Smoking", types: KL, options: () => SMOKING },
      { key: "drug_usage", label: "Drug use", types: KL, options: () => DRUGS },
      {
        key: "pornography_consumption",
        label: "Pornography",
        types: ["knight"],
        options: () => [
          opt("No, never", "Never"),
          opt("I have, but no longer do", "In the past, no longer"),
          opt("Yes, occasionally", "Occasionally"),
          opt("Yes, frequently", "Frequently"),
        ],
      },
      { key: "tattoos", label: "Tattoos", types: KL, options: () => TATTOOS },
      { key: "piercings", label: "Piercings", types: KL, options: () => PIERCINGS },
      {
        key: "physical_appearance_importance",
        label: "Appearance importance",
        types: KL,
        options: () => APPEARANCE_IMPORTANCE,
      },
      { key: "wears_dresses", label: "Dresses & skirts", types: ["lady"], options: () => WEARS_DRESSES },
      { key: "pets", label: "Pets", types: KL, options: () => PETS },
    ],
  },
  {
    title: "Work, skills and interests",
    fields: [
      { key: "knight_career", label: "Career", types: ["knight"], kind: "text", placeholder: "Job or trade" },
      { key: "college_education", label: "College education", types: ALL, options: collegeOptions },
      { key: "skills", label: "Skills", types: ALL, options: (t) => asOpts(t === "knight" ? KNIGHT_SKILLS : LADY_SKILLS) },
      { key: "interests", label: "Interests", types: ALL, options: (t) => asOpts(t === "knight" ? KNIGHT_INTERESTS : LADY_INTERESTS) },
    ],
  },
  {
    title: "Family background",
    fields: [
      { key: "father_relationship", label: "Relationship with father", types: KL, options: () => asOpts(["Good and supportive", "Difficult or distant", "Not in my life, or passed away"]) },
      { key: "mother_relationship", label: "Relationship with mother", types: KL, options: () => asOpts(["Good and loving", "Challenging or strained", "Not in my life, or passed away"]) },
      { key: "siblings", label: "Siblings", types: KL, kind: "count", counts: ["brothers_count", "sisters_count"], options: () => COUNTS },
      { key: "children", label: "Current children", types: KL, kind: "count", counts: ["sons_count", "daughters_count"], options: () => COUNTS },
      { key: "pregnancy", label: "Pregnancy history", types: ["lady"], options: () => PREGNANCY },
    ],
  },
  {
    title: "Marriage",
    fields: [
      { key: "marital_headship", label: "Marital headship", types: KL, options: () => MARITAL_HEADSHIP },
      { key: "divorce_beliefs", label: "Divorce beliefs", types: KL, options: () => DIVORCE },
      { key: "wedding_ceremony_preference", label: "Wedding ceremony", types: KL, options: () => WEDDING },
      { key: "wife_lastname_preference", label: "Last name", types: KL, options: lastNameOptions },
      { key: "family_goals", label: "Family size", types: KL, options: () => FAMILY_GOALS },
    ],
  },
  {
    title: "Home and children",
    fields: [
      { key: "work_preference", label: "Work outside the home", types: KL, options: workPreferenceOptions },
      { key: "homemaker_importance", label: "Homemaking", types: ["lady"], options: () => HOMEMAKER },
      { key: "provider_importance", label: "Provider importance", types: ["lady"], options: () => PROVIDER },
      { key: "enjoys_cooking_cleaning", label: "Cooking", types: ["lady"], options: () => COOKING },
      { key: "homeschooling_preference", label: "Homeschooling", types: ["lady"], options: () => HOMESCHOOL },
      { key: "daycare_preference", label: "Daycare", types: ["lady"], options: () => DAYCARE },
    ],
  },
  {
    title: "Suitor and daughter",
    fields: [
      { key: "denomination_preference", label: "Denomination requirement", types: ["patriarch"], options: () => DENOM_PREF },
      { key: "preferred_age_range", label: "Preferred suitor age", types: ["patriarch"], options: () => PREFERRED_AGE },
      { key: "career_preference", label: "Career expectation", types: ["patriarch"], options: () => CAREER_PREF },
      { key: "education_preference", label: "Education expectation", types: ["patriarch"], options: () => EDUCATION_PREF },
      { key: "desired_qualities", label: "Desired qualities", types: ["patriarch"], options: () => DESIRED_QUALITIES },
      { key: "dowry", label: "Dowry", types: ["patriarch"], options: () => DOWRY },
      { key: "courtship_involvement", label: "Courtship involvement", types: ["patriarch"], options: () => COURTSHIP },
    ],
  },
];

const CRITERIA = new Map(
  SECTIONS.flatMap((s) => s.fields).map((f) => [f.key, f] as const)
);

export const getCriterion = (key: string): Criterion | undefined =>
  CRITERIA.get(key);

export const sectionsFor = (t: TargetType) =>
  SECTIONS.map((s) => ({
    title: s.title,
    fields: s.fields.filter((f) => f.types.includes(t)),
  })).filter((s) => s.fields.length > 0);

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------

export type FilterItem = {
  key: string;
  must: boolean; // true: must have, false: nice to have
  values: string[]; // chosen options
  min: string; // age or height range
  max: string;
  text: string; // free text search
};

export const newFilterItem = (key: string): FilterItem => ({
  key,
  must: true,
  values: [],
  min: "",
  max: "",
  text: "",
});

// An item with nothing chosen yet doesn't filter or rank anyone.
export const isItemSet = (i: FilterItem): boolean =>
  i.values.length > 0 || i.min !== "" || i.max !== "" || i.text.trim() !== "";

// ---------------------------------------------------------------------------
// Matching and ranking
// ---------------------------------------------------------------------------

const same = (v: unknown) =>
  careerPreference(String(v ?? "")).trim().toLowerCase();

const inRange = (n: number, min: number | null, max: number | null) =>
  (min === null || n >= min) && (max === null || n <= max);

// True when the profile satisfies the item. A blank answer never matches.
export const matchesItem = (profile: any, item: FilterItem): boolean => {
  const criterion = getCriterion(item.key);
  if (!criterion || !isItemSet(item)) return true;
  const value = profile?.[item.key];

  switch (criterion.kind) {
    case "age": {
      const age = parseInt(value, 10);
      if (Number.isNaN(age)) return false;
      const min = parseInt(item.min, 10);
      const max = parseInt(item.max, 10);
      return inRange(
        age,
        Number.isNaN(min) ? null : min,
        Number.isNaN(max) ? null : max
      );
    }
    case "height": {
      const at = HEIGHT_OPTIONS.indexOf(value);
      if (at === -1) return false;
      return inRange(
        at,
        item.min ? HEIGHT_OPTIONS.indexOf(item.min) : null,
        item.max ? HEIGHT_OPTIONS.indexOf(item.max) : null
      );
    }
    case "text":
      return same(value).includes(same(item.text));
    case "count": {
      const parts = (criterion.counts ?? [])
        .map((c) => profile?.[c])
        .filter((n) => n !== null && n !== undefined)
        .map(Number);
      if (parts.length === 0) return false;
      const total = parts.reduce((a, b) => a + b, 0);
      const band = total === 0 ? "0" : total <= 3 ? "1-3" : "4+";
      return item.values.includes(band);
    }
    default: {
      // Some columns hold a list (skills); any one shared answer is a match.
      const answers = (Array.isArray(value) ? value : [value]).map(same);
      return item.values.some((v) => answers.includes(same(v)));
    }
  }
};

export type RankedProfile<T> = {
  profile: T;
  matched: string[]; // labels of the nice to haves this person meets
};

// Drops anyone missing a must have, then puts the people who meet the most
// nice to haves first. Ties keep their original order.
export const rankProfiles = <T,>(
  profiles: T[],
  items: FilterItem[]
): RankedProfile<T>[] => {
  const active = items.filter(isItemSet);
  const must = active.filter((i) => i.must);
  const nice = active.filter((i) => !i.must);
  return profiles
    .filter((p) => must.every((i) => matchesItem(p, i)))
    .map((profile) => ({
      profile,
      matched: nice
        .filter((i) => matchesItem(profile, i))
        .map((i) => getCriterion(i.key)!.label),
    }))
    .sort((a, b) => b.matched.length - a.matched.length);
};

// Short description of what was chosen, e.g. "Baptist or Methodist".
export const describeItem = (item: FilterItem, t: TargetType): string => {
  if (!isItemSet(item)) return "Choose below";
  const criterion = getCriterion(item.key);
  if (criterion?.kind === "text") return `Includes "${item.text.trim()}"`;
  if (criterion?.kind === "age" || criterion?.kind === "height") {
    if (item.min && item.max) return `${item.min} to ${item.max}`;
    return item.min ? `${item.min} and up` : `Up to ${item.max}`;
  }
  const options = criterion?.options?.(t) ?? [];
  return item.values
    .map((v) => options.find((o) => o.value === v)?.label ?? v)
    .join(" or ");
};
