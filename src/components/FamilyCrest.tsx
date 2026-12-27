import { cn } from "@/lib/utils";

// A patriarch's family crest, drawn from his answers: his daughter's eyes color
// the shield and her hair the band, her skills are the symbols, her first value
// is the motto, and his part in the courtship sets the stars.

export const SHIELD_COLORS: Record<string, string> = {
  Blue: "#1d4ed8", Brown: "#6b3816", Green: "#166534", Hazel: "#76681a", Gray: "#4b5563", Amber: "#b45309",
};
export const BAND_COLORS: Record<string, string> = {
  Black: "#1c1917", Brown: "#7a4a2a", Blonde: "#f0cf73", Red: "#c2541f", Gray: "#c4c0bb",
};

const HEART = "M12 21C5 15.5 2.5 12 2.5 8.3A5 5 0 0 1 12 6a5 5 0 0 1 9.500 2.300C21.500 12 19 15.500 12 21z";
const STAR = "M12 1.500l3 7.200 7.800.6-6 5.100 1.900 7.600L12 17.900 5.300 22l1.900-7.600-6-5.100 7.800-.6z";

// One 24 by 24 symbol for every skill a patriarch can choose.
export const SKILL_SYMBOLS: Record<string, string> = {
  "Animal Husbandry": "M4 22v-3h1.500C1 11 4 2 12 2s11 9 6.500 17H20v3h-6v-3.500C18 12 17 6 12 6S6 12 10 18.500V22z",
  "Basic Nursing Care": "M9 2h6v7h7v6h-7v7H9v-7H2V9h7z",
  Beekeeping: "M9 2h6v3H9zM6 6h12v3.500H6zM4 10.500h16V14H4zM3 15h18v5.500h-7V18a2 2 0 0 0-4 0v2.500H3z",
  "Candle Making": "M12 1q5 5 2 8.500h-4Q7 6 12 1zM8 10.500h8V20H8zM5 21h14v2H5z",
  "Caregiving for Elders": "M10 2.500a6 6 0 0 1 12 0V6h-3.500V3a2.500 2.500 0 0 0-5 0v19.500H10zM6 12a3 3 0 1 1 0-6 3 3 0 0 1 0 6zM2 22.500v-6a4 4 0 0 1 6.500-3v9z",
  Childcare: HEART,
  "Cooking and Baking": "M3 9.500h18V18a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM1 11h1.500v4H1zM21.500 11H23v4h-1.500zM2 5.500h20V8H2zM10 3h4v2h-4z",
  "Floral Arrangement": "M6 2l3 3 3-4 3 4 3-3v7a6 6 0 0 1-5 5.900V18q2-3 6-3 0 5-6 5v3h-2v-3q-6 0-6-5 4 0 6 3v-3.100A6 6 0 0 1 6 9z",
  "Gardening and Cultivation": "M11 22V13C4 13 2 9 2 4c6 0 9 3 10 6 1-4 4-7 10-7 0 6-3 9-9 9v10z",
  Homemaking: "M12 2l11 9h-3v11h-5.500v-7h-5v7H4V11H1z",
  Homeschooling: "M1 4q6-2 10 1v16q-4-3-10-1zM23 4q-6-2-10 1v16q4-3 10-1z",
  "Household Budgeting": "M12 1.500a10.500 10.500 0 1 0 0 21 10.500 10.500 0 0 0 0-21zM12 4.500a7.500 7.500 0 1 1 0 15 7.500 7.500 0 0 1 0-15zM10.700 7h2.600v10h-2.600z",
  "Interior Decoration": "M7 2h10l4 10H3zM11 13h2v6h4v3H7v-3h4z",
  "Pottery and Ceramics": "M8 2h8v2.500l-1.500 2C19 8 20.500 11 20.500 14c0 4-2.500 6.500-4.500 8H8c-2-1.500-4.500-4-4.500-8 0-3 1.500-6 6-7.500L8 4.500z",
  "Preservation and Canning": "M7 1.500h10V5H7zM5.500 6h13A2.500 2.500 0 0 1 21 8.500V20a2.500 2.500 0 0 1-2.500 2.500h-13A2.500 2.500 0 0 1 3 20V8.500A2.500 2.500 0 0 1 5.500 6zM6.500 11v7h11v-7z",
  Quilting: "M12 1l5 5-5 5-5-5zM12 13l5 5-5 5-5-5zM6 7l5 5-5 5-5-5zM18 7l5 5-5 5-5-5z",
  "Sewing and Embroidery": "M5 2h14v4h-2v12h2v4H5v-4h2V6H5zM9 8h6v1.500H9zM9 11h6v1.500H9zM9 14h6v1.500H9z",
  Singing: "M8 3l13-2v15.500A3.500 3.500 0 1 1 18 13V6l-7 1v11.500A3.500 3.500 0 1 1 8 15z",
  "Soap Making": "M12 1.500c4.500 6 7 9.500 7 13.500a7 7 0 0 1-14 0c0-4 2.500-7.500 7-13.500z",
};

const starsFor = (involvement?: string | null) =>
  involvement?.startsWith("Direct") ? 4 : involvement?.startsWith("Active") ? 3 : involvement?.startsWith("Moderate") ? 2 : 0;

const SPOTS = [[24, 88], [166, 88], [95, 170]];

export function FamilyCrest({ profile, className, onDark = false }: { profile: any; className?: string; onDark?: boolean }) {
  const family = profile?.last_name?.trim() || "";
  const stars = starsFor(profile?.courtship_involvement);
  const motto = profile?.traditional_values?.[0];

  return (
    <div role="img" aria-label={`Crest of the house of ${family || "your family"}`} className={cn("text-center", className)}>
      <svg viewBox="-50 0 350 334" className="block w-full" aria-hidden="true">
        <path d="M4 4H246V130C246 212 190 258 125 286 60 258 4 212 4 130Z" fill="#f2b83c" />
        <path d="M14 14H236V130C236 204 184 247 125 274 66 247 14 204 14 130Z" fill={SHIELD_COLORS[profile?.eye_color] ?? "#78716c"} />
        <path d="M14 14H236V74H14Z" fill="#fff" />
        <path d="M14 74H236v7H14Z" fill="#f2b83c" />
        <path d="M22 188L125 119l103 69-9 20L125 154 31 208Z" fill={BAND_COLORS[profile?.hair_color] ?? "#f2b83c"} stroke="#f2b83c" strokeWidth="5" />
        {Array.from({ length: stars }, (_, i) => (
          <path key={i} d={STAR} fill="#e11d48" transform={`translate(${125 - stars * 23 + i * 46 + 4} 25) scale(1.58)`} />
        ))}
        {SPOTS.map(([x, y], i) => {
          const symbol = SKILL_SYMBOLS[profile?.skills?.[i]];
          return symbol ? <path key={i} d={symbol} fill="#fff" fillRule="evenodd" transform={`translate(${x} ${y}) scale(2.5)`} /> : null;
        })}
        <path d="M-50 282h58v50h-58l16-25ZM300 282h-58v50h58l-16-25Z" fill="#9f1239" />
        <path d="M-16 318h24v14ZM266 318h-24v14Z" fill={onDark ? "#2a020e" : "#4c0519"} />
        <path d="M-16 262H266v56H-16Z" fill="#e11d48" />
        <text
          x="125"
          y="302"
          textAnchor="middle"
          fill="#fff"
          fontFamily="'Grenze Gotisch', Georgia, serif"
          fontSize={family.length > 9 ? 31 : 37}
          // Squeeze long names so they stay on the ribbon.
          {...(family.length > 11 ? { textLength: 262, lengthAdjust: "spacingAndGlyphs" as const } : {})}
        >
          House of {family || "..."}
        </text>
      </svg>
      {motto && <p className={cn("mt-1 text-sm font-medium", onDark ? "text-[#ffe0a3]" : "text-stone-600")}>{motto}</p>}
    </div>
  );
}
