// The drawings used in the sign-up pages.

export const Envelope = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 320 250" className={className} aria-hidden="true">
    <g transform="rotate(-8 160 125)">
    <rect x="14" y="26" width="292" height="196" rx="8" fill="#e11d48" />
    <path d="M14 222L134 112h52L306 222Z" fill="#f43f5e" />
    <path d="M16 26H304L172 138a18 18 0 0 1-24 0Z" fill="#be123c" />
    <circle cx="160" cy="134" r="38" fill="#9f1239" stroke="#be123c" strokeWidth="5" />
    <g transform="translate(140 113) scale(1.700)">
    <path d="M12 21C5 15.500 2.500 12 2.500 8.300A5 5 0 0 1 12 6a5 5 0 0 1 9.500 2.300C21.500 12 19 15.500 12 21z" fill="#ffd9de" /></g></g>
  </svg>
);

export const Helmet = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 320 340" className={className} aria-hidden="true">
    <path d="M150 74C120 10 210-8 262 30c34 26 42 78 22 120-10-48-46-78-104-70Z" fill="#e11d48" />
    <path d="M176 76c40-34 84-12 104 40" fill="none" stroke="#9f1239" strokeWidth="7" strokeLinecap="round" />
    <path d="M54 190C54 108 98 70 160 70s106 38 106 120v64c0 30-44 62-106 76-62-14-106-46-106-76Z" fill="#fff" />
    <path d="M160 70c62 0 106 38 106 120v64c0 30-44 62-106 76Z" fill="#cfdbe6" />
    <path d="M44 164h232v46H176v96h-32v-96H44Z" fill="#1c1917" />
    <path d="M58 178h92v16H58ZM170 178h92v16h-92Z" fill="#6b7785" />
    <g fill="#1c1917">
    <circle cx="92" cy="244" r="6" />
    <circle cx="116" cy="256" r="6" />
    <circle cx="92" cy="270" r="6" />
    <circle cx="228" cy="244" r="6" />
    <circle cx="204" cy="256" r="6" />
    <circle cx="228" cy="270" r="6" /></g>
  </svg>
);

export const KnightPortrait = ({ className, hairColor, eyeColor }: { className?: string; hairColor: string; eyeColor: string }) => (
  <svg viewBox="28 -4 272 344" className={className} role="img" aria-label="A knight with your hair and eye color">
    <path d="M150 74C120 10 210-8 262 30c34 26 42 78 22 120-10-48-46-78-104-70Z" fill="#e11d48" />
    <path d="M54 190C54 108 98 70 160 70s106 38 106 120v64c0 30-44 62-106 76-62-14-106-46-106-76Z" fill="#fff" />
    <path d="M160 70c62 0 106 38 106 120v64c0 30-44 62-106 76Z" fill="#cfdbe6" />
    <path d="M90 160h140v78c0 38-36 60-70 66-34-6-70-28-70-66Z" fill="#fff8f0" />
    <path d="M90 160h140v78c0 38-36 60-70 66-34-6-70-28-70-66Z" fill="none" stroke="#1c1917" strokeWidth="5" />
    <path d="M93 226c10 20 34 14 50 7q17-7 34 0c16 7 40 13 50-7v12c0 36-34 57-67 63-33-6-67-27-67-63Z" fill={hairColor} />
    <path d="M93 160h134v20q-28 14-60 0-36 22-74 6Z" fill={hairColor} />
    <path d="M112 200q13-8 27-1M181 199q14-7 27 1" fill="none" stroke={hairColor} strokeWidth="6" strokeLinecap="round" />
    <circle cx="126" cy="215" r="8.500" fill={eyeColor} />
    <circle cx="194" cy="215" r="8.500" fill={eyeColor} />
    <circle cx="126" cy="215" r="3.500" fill="#1c1917" />
    <circle cx="194" cy="215" r="3.500" fill="#1c1917" />
    <path d="M160 208q-7 16 2 18" fill="none" stroke="#d8b9a0" strokeWidth="4" strokeLinecap="round" />
    <path d="M145 250q15 9 30 0" fill="none" stroke="#fff8f0" strokeWidth="5" strokeLinecap="round" />
    <path d="M44 116h232v42H44Z" fill="#1c1917" />
    <path d="M60 128h88v16H60ZM172 128h88v16h-88Z" fill="#6b7785" />
  </svg>
);

// Flowers in her crown: left to right, their place, color and size.
const FLOWERS: [number, number, string, number][] = [[66, 69, "#fff", 0.85], [82, 58, "#f43f5e", 1], [100, 54, "#fff", 1.15], [118, 58, "#f43f5e", 1], [134, 69, "#fff", 0.85]];
const WAVES = "M100 36C68 36 54 58 58 88c2 16-10 20-8 36 2 12-8 18-4 32 8 14 28 10 34-4h40c6 14 26 18 34 4 4-14-6-20-4-32 2-16-10-20-8-36 4-30-10-52-42-52Z";
const PARTING = "M100 44c26 0 40 17 36 50-14-7-30-20-36-40Z";

// Her skin stays the color of paper, so she doesn't suggest any one race.
export const LadyPortrait = ({ className, hairColor, eyeColor }: { className?: string; hairColor: string; eyeColor: string }) => (
  <svg viewBox="22 28 156 176" preserveAspectRatio="xMidYMax slice" className={className} role="img" aria-label="A lady with your hair and eye color">
    <path d={WAVES} fill={hairColor} />
    <path d={WAVES} fill="#1c0a10" opacity=".17" />
    <path d="M87 136c0 10-2 13-8 15 8 14 34 14 42 0-6-2-8-5-8-15Z" fill="#fffaf7" />
    <path d="M87 120h26v28c-4 10-22 10-26 0Z" fill="#fde2e6" />
    <path d="M22 204c3-36 34-46 58-53 6 12 34 12 40 0 24 7 55 17 58 53Z" fill="#be123c" />
    <path d="M100 160c8 0 16-3 20-9 24 7 55 17 58 53h-78Z" fill="#9f1239" />
    <path d="M79 151c6 13 36 13 42 0l7 2.500c-7 20-49 20-56 0Z" fill="#ffd9de" />
    <path d="M69 86c0-25 13-36 31-36s31 11 31 36c0 30-17 49-31 49S69 116 69 86Z" fill="#fffaf7" />
    {[86, 114].map((x) => (
      <g key={x}>
        <ellipse cx={x} cy="97" rx="4" ry="4.800" fill={eyeColor} />
        <circle cx={x} cy="97" r="2.200" fill="#1c1917" />
        <circle cx={x + 1.3} cy="95.200" r="1.100" fill="#fff" />
      </g>
    ))}
    <path d="M79 95q6-7 13-1M121 95q-6-7-13-1" fill="none" stroke="#4c0519" strokeWidth="2.400" strokeLinecap="round" />
    <path d="M80 85q6-3 11-1M120 85q-6-3-11-1" fill="none" stroke="#4c0519" strokeWidth="1.800" strokeLinecap="round" opacity=".55" />
    <path d="M100 100q-2.500 7 1 8" fill="none" stroke="#e8b4bc" strokeWidth="2.200" strokeLinecap="round" />
    <path d="M92 117q8 6.500 16 0" fill="none" stroke="#be123c" strokeWidth="3" strokeLinecap="round" />
    <g fill="#f58da0" opacity=".45"><circle cx="79" cy="108" r="5" /><circle cx="121" cy="108" r="5" /></g>
    <path d="M100 44c-26 0-40 17-36 50 14-7 30-20 36-40Z" fill={hairColor} />
    <path d={PARTING} fill={hairColor} />
    <path d={PARTING} fill="#1c0a10" opacity=".1" />
    <path d="M65 86c-6 18 2 24-6 38s4 22-4 38c12 4 20-4 20-14 0-14-4-16-2-30s-4-18-2-30ZM135 86c6 18-2 24 6 38s-4 22 4 38c-12 4-20-4-20-14 0-14 4-16 2-30s4-18 2-30Z" fill={hairColor} />
    <path d="M63 72q37-34 74 0" fill="none" stroke="#15803d" strokeWidth="4.500" />
    {FLOWERS.map(([x, y, color, size]) => (
      <g key={x} transform={`translate(${x} ${y}) scale(${size})`}>
        {[0, 72, 144, 216, 288].map((turn) => <circle key={turn} cy="-5" r="4.300" fill={color} transform={`rotate(${turn})`} />)}
        <circle r="3" fill="#ffd166" />
      </g>
    ))}
  </svg>
);

export const Church = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 300 330" className={className} aria-hidden="true">
    <path d="M146 6h8v18h16v8h-16v28h-8V32h-16v-8h16Z" fill="#1c1917" />
    <path d="M150 52l48 72v206h-96V124Z" fill="#fff" />
    <path d="M150 52l48 72H102Z" fill="#e11d48" />
    <path d="M198 190l84 44v96h-84Z" fill="#f4e7d3" />
    <path d="M102 190l-84 44v96h84Z" fill="#f4e7d3" />
    <path d="M198 172l98 56v18l-98-52ZM102 172L4 228v18l98-52Z" fill="#1c1917" />
    <circle cx="150" cy="166" r="22" fill="#1d4ed8" />
    <path d="M150 144v44M128 166h44" stroke="#fff" strokeWidth="4" />
    <path d="M124 330v-62a26 26 0 0 1 52 0v62Z" fill="#8a4b22" />
    <path d="M46 316v-34a13 13 0 0 1 26 0v34ZM228 316v-34a13 13 0 0 1 26 0v34Z" fill="#1d4ed8" />
  </svg>
);

export const Dog = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 186 206" className={className} aria-hidden="true">
    <path d="M132 160q38-4 36-44" fill="none" stroke="#8a4b22" strokeWidth="15" strokeLinecap="round" />
    <path d="M44 206V126q0-38 42-38t52 50v68Z" fill="#a85d2b" />
    <path d="M62 206v-60M96 206v-42" stroke="#8a4b22" strokeWidth="5" strokeLinecap="round" />
    <rect x="28" y="24" width="96" height="88" rx="40" fill="#a85d2b" />
    <path d="M36 34q-28 4-24 58 18 6 26-14ZM116 34q28 4 24 58-18 6-26-14Z" fill="#6b3816" />
    <ellipse cx="76" cy="88" rx="28" ry="22" fill="#f6dfc8" />
    <circle cx="56" cy="62" r="6" fill="#1c1917" />
    <circle cx="96" cy="62" r="6" fill="#1c1917" />
    <ellipse cx="76" cy="78" rx="10" ry="7" fill="#1c1917" />
    <path d="M66 94q10 8 20 0" fill="none" stroke="#1c1917" strokeWidth="4" strokeLinecap="round" />
    <path d="M48 116h58" stroke="#e11d48" strokeWidth="11" strokeLinecap="round" />
  </svg>
);

export const Cat = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 138 170" className={className} aria-hidden="true">
    <path d="M104 152q32 0 22-44-6-22 8-34" fill="none" stroke="#3f3f46" strokeWidth="11" strokeLinecap="round" />
    <path d="M26 170v-46q2-36 36-36t44 40v42Z" fill="#52525b" />
    <path d="M22 20l22 18h36l22-18v42q0 34-40 34T22 62Z" fill="#52525b" />
    <circle cx="47" cy="60" r="6" fill="#fff2b3" />
    <circle cx="77" cy="60" r="6" fill="#fff2b3" />
    <path d="M57 71h10l-5 6z" fill="#ffd9de" />
    <path d="M12 68l22 4M12 82l22-4M112 68l-22 4M112 82l-22-4" stroke="#1c1917" strokeWidth="2.500" strokeLinecap="round" />
  </svg>
);

export const Castle = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 230 220" className={className} aria-hidden="true">
    <path d="M20 220V60h22v18h22V60h22v18h58V60h22v18h22V60h22v160Z" fill="#fff" />
    <path d="M78 220v-62a37 37 0 0 1 74 0v62Z" fill="#1c1917" />
    <path d="M115 158v62" stroke="#ffd166" strokeWidth="4" />
    <path d="M115 78V8" stroke="#1c1917" strokeWidth="6" strokeLinecap="round" />
    <path d="M118 8l52 17-52 17Z" fill="#ffd166" />
    <rect x="38" y="104" width="16" height="30" rx="8" fill="#1c1917" />
    <rect x="176" y="104" width="16" height="30" rx="8" fill="#1c1917" />
  </svg>
);

// The knight who answers questions on the FAQ page.
export const KnightBust = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 340 460" className={className} aria-hidden="true">
    <path d="M6 460C8 372 66 322 170 322s162 50 164 138Z" fill="#b9ab95" />
    <path d="M170 322c104 0 162 50 164 138H170Z" fill="#978870" />
    <path d="M96 336c22-10 48-14 74-14s52 4 74 14l10 124H86Z" fill="#e11d48" />
    <path d="M170 322c26 0 52 4 74 14l10 124h-84Z" fill="#be123c" />
    <path d="M160 356h20v32h32v20h-32v52h-20v-52h-32v-20h32Z" fill="#f2b83c" />
    <path d="M104 306h132l14 32c-24 14-52 20-80 20s-56-6-80-20Z" fill="#8a7b64" />

    <g transform="translate(10 0)">
    <path d="M150 74C120 10 210-8 262 30c34 26 42 78 22 120-10-48-46-78-104-70Z" fill="#e11d48" />
    <path d="M176 76c40-34 84-12 104 40" fill="none" stroke="#9f1239" strokeWidth="7" strokeLinecap="round" />
    <path d="M54 190C54 108 98 70 160 70s106 38 106 120v64c0 30-44 62-106 76-62-14-106-46-106-76Z" fill="#efe6d6" />
    <path d="M160 70c62 0 106 38 106 120v64c0 30-44 62-106 76Z" fill="#cbbda5" />
    <path d="M40 160h240v54H40Z" fill="#f2b83c" />
    <path d="M160 160h120v54H160Z" fill="#d99a24" />
    <path d="M50 172h220v30H50Z" fill="#2a1016" />
    <path d="M142 202h36v112l-18 12-18-12Z" fill="#f2b83c" />
    <path d="M160 202h18v112l-18 12Z" fill="#d99a24" />
    <g fill="#2a1016">
    <circle cx="92" cy="244" r="6" />
    <circle cx="116" cy="256" r="6" />
    <circle cx="92" cy="270" r="6" />
    <circle cx="228" cy="244" r="6" />
    <circle cx="204" cy="256" r="6" />
    <circle cx="228" cy="270" r="6" />
    </g>
    </g>
  </svg>
);
