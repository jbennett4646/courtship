import Link from "next/link";
import { HEART } from "@/components/join/shared";
import { coupleName, type Couple, type Glass, type Picture } from "@/lib/couples";

// Drawing sizes. The arched top is fixed, and rows are added as couples join.
const W = 560;
const LEFT = 30;
const TOP = 300;
const PANE_W = 250;
const PANE_H = 186;
const LEAD = "#1a0a10";

const GLASS: Record<Glass, [string, string, string]> = {
  // main, rays, corners
  rose: ["#e11d48", "#fb7185", "#be123c"],
  blue: ["#1d4ed8", "#60a5fa", "#1e40af"],
  gold: ["#d99a24", "#ffd166", "#b97a10"],
  green: ["#15803d", "#4ade80", "#166534"],
};

const PICTURES: Record<Picture, React.ReactNode> = {
  rings: (
    <g fill="none" stroke="#ffd166" strokeWidth="8">
      <circle cx="-16" r="25" />
      <circle cx="16" r="25" />
      <path d="M0 -19A25 25 0 0 1 9 0" />
    </g>
  ),
  castle: (
    <>
      <path d="M-32 34V-24H-20V-13H-8V-24H8V-13H20V-24H32V34Z" fill="#ffd166" />
      <path d="M-11 34V14a11 11 0 0 1 22 0V34Z" fill="#1c1917" />
    </>
  ),
  heart: <path d={HEART} fill="#e11d48" stroke="#fff6e0" strokeWidth="1.2" transform="translate(-37 -40) scale(3.1)" />,
  tree: (
    <>
      <path d="M-5 4H5V36H-5Z" fill="#6b3816" />
      <circle cy="-14" r="24" fill="#b6eba0" />
      <circle cx="-19" cy="2" r="15" fill="#9bdc80" />
      <circle cx="19" cy="2" r="15" fill="#9bdc80" />
    </>
  ),
  cross: <path d="M-7 -38H7V-18H27V-4H7V38H-7V-4H-27V-18H-7Z" fill="#fff3cd" />,
};

// Rays of light behind the picture, fanned over the top half.
const RAYS = Array.from({ length: 9 }, (_, i) => {
  const at = (deg: number) => {
    const a = (Math.PI * deg) / 180;
    return `${Math.round(150 * Math.cos(a))} ${Math.round(6 + 150 * Math.sin(a))}`;
  };
  return `M0 6L${at(180 + i * 22.5)}L${at(191 + i * 22.5)}Z`;
}).join("");

// Long names shrink to stay on the scroll.
const nameSize = (...names: string[]) => Math.min(28, Math.floor((28 * 17) / Math.max(...names.map((n) => n.length))));

const gothic = { fontFamily: "'Grenze Gotisch', Georgia, serif", textAnchor: "middle" as const };

function Pane({ id, x, y, couple, next }: { id: string; x: number; y: number; couple?: Couple; next: boolean }) {
  const middle = x + PANE_W / 2;
  const scroll = y + 104;
  const [glass, rays, corners] = couple ? GLASS[couple.glass] : ["#3f2434", "", "#36202d"];
  const arch = `M${x + 18} ${y + PANE_H}V${y + 72}Q${x + 22} ${y + 22} ${middle} ${y + 10}Q${x + PANE_W - 22} ${y + 22} ${x + PANE_W - 18} ${y + 72}V${y + PANE_H}Z`;
  const paper = `M${x + 24} ${scroll}H${x + PANE_W - 24}V${scroll + 68}H${x + 24}Z`;
  return (
    <g>
      <path d={`M${x} ${y}h${PANE_W}v${PANE_H}h${-PANE_W}Z`} fill={corners} />
      <path d={arch} fill={glass} />
      {couple && (
        <>
          <clipPath id={id}><path d={arch} /></clipPath>
          <g clipPath={`url(#${id})`}><path d={RAYS} fill={rays} opacity=".55" transform={`translate(${middle} ${y + 58})`} /></g>
          <g transform={`translate(${middle} ${y + 58})`}>{PICTURES[couple.picture]}</g>
        </>
      )}
      <path d={arch} fill="none" stroke={LEAD} strokeWidth="5" />
      <path
        d={`M${x + 6} ${scroll + 12}H${x + 40}V${scroll + 76}H${x + 6}L${x + 17} ${scroll + 44}ZM${x + PANE_W - 6} ${scroll + 12}H${x + PANE_W - 40}V${scroll + 76}H${x + PANE_W - 6}L${x + PANE_W - 17} ${scroll + 44}Z`}
        fill={couple ? "#d9b878" : "#241520"}
        stroke={LEAD}
        strokeWidth="4"
      />
      <path d={paper} fill={couple ? "#fff6e0" : "#2e1a26"} stroke={LEAD} strokeWidth="4.5" />
      {couple && (
        <g fill="#2a1016" fontSize={nameSize(`${couple.husband} & ${couple.wife}`, couple.last_name)} {...gothic}>
          <text x={middle} y={scroll + 29}>{couple.husband} &amp; {couple.wife}</text>
          <text x={middle} y={scroll + 58}>{couple.last_name}</text>
        </g>
      )}
      {next && (
        <>
          <path d={paper} fill="none" stroke="#ffd166" strokeWidth="3" strokeDasharray="9 8" />
          <text x={middle} y={scroll + 43} fill="#ffd166" fontSize="28" {...gothic}>Your names here</text>
        </>
      )}
    </g>
  );
}

const ROSE = ["#e11d48", "#ffd166", "#1d4ed8", "#ffd166", "#e11d48", "#ffd166", "#1d4ed8", "#ffd166"].map((fill, i) => {
  const at = (deg: number) => {
    const a = (Math.PI * deg) / 180;
    return `${(280 + 88 * Math.cos(a)).toFixed(1)} ${(186 + 88 * Math.sin(a)).toFixed(1)}`;
  };
  return { fill, d: `M280 186L${at(i * 45 - 22.5)}A88 88 0 0 1 ${at(i * 45 + 22.5)}Z` };
});

// One pane on its own, for seeing yours before you send it.
export function PanePreview({ couple }: { couple: Couple }) {
  return (
    <svg viewBox={`-5 -5 ${PANE_W + 10} ${PANE_H + 10}`} className="block h-auto w-full" aria-hidden="true">
      <Pane id="ledger-preview" x={0} y={0} couple={couple} next={false} />
      <path d={`M0 0h${PANE_W}v${PANE_H}h${-PANE_W}Z`} fill="none" stroke={LEAD} strokeWidth="8" />
    </svg>
  );
}

// The window. Panes fill from the bottom, the first couple at the lower left.
export function LedgerWindow({ couples, chosen, onChoose }: { couples: Couple[]; chosen: number; onChoose: (i: number) => void }) {
  // Always a free pane for the next couple, and never fewer than three rows.
  const rows = Math.max(3, Math.ceil((couples.length + 1) / 2));
  const bottom = TOP + rows * PANE_H;
  const height = bottom + 52;
  const spot = (i: number) => ({ x: LEFT + (i % 2) * PANE_W, y: bottom - PANE_H * (Math.floor(i / 2) + 1) });
  const glass = `M30 ${bottom}V276C30 156 146 58 280 14C414 58 530 156 530 276V${bottom}Z`;

  // The drawing can't be tapped or tabbed to, so real buttons lie over it.
  const over = (i: number): React.CSSProperties => {
    const { x, y } = spot(i);
    return { left: `${(x / W) * 100}%`, top: `${((y + 18) / height) * 100}%`, width: `${(PANE_W / W) * 100}%`, height: `${(PANE_H / height) * 100}%` };
  };
  const ring = "absolute rounded focus:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-white";

  return (
    <div className="relative">
      <svg viewBox={`0 -18 ${W} ${height}`} className="block h-auto w-full" aria-hidden="true">
        <clipPath id="ledger-glass"><path d={glass} /></clipPath>
        <path d={`M6 ${bottom + 16}V274C6 140 132 34 280 -12C428 34 554 140 554 274V${bottom + 16}Z`} fill="#cbbda5" />
        <path d={`M280 -12C428 34 554 140 554 274V${bottom + 16}H280Z`} fill="#b9ab95" />
        <path d={`M0 ${bottom + 10}h${W}v20H0Z`} fill="#efe6d6" />
        <g clipPath="url(#ledger-glass)">
          <path d={`M0 0H${W}V${TOP}H0Z`} fill="#3f2434" />
          <path d={`M0 0H280V${TOP}H0Z`} fill="#4a2c3e" />
          <path d="M280 0V98M0 186H192M368 186H560M96 0L218 124M464 0L342 124M166 300L218 248M394 300L342 248" stroke={LEAD} strokeWidth="7" />
          {ROSE.map(({ fill, d }) => <path key={d} d={d} fill={fill} stroke={LEAD} strokeWidth="5" />)}
          <circle cx="280" cy="186" r="88" fill="none" stroke={LEAD} strokeWidth="8" />
          <circle cx="280" cy="186" r="46" fill="#fff3cd" stroke={LEAD} strokeWidth="6" />
          <path d={HEART} fill="#e11d48" transform="translate(248 154) scale(2.7)" />
          {Array.from({ length: rows * 2 }, (_, i) => (
            <Pane key={i} id={`ledger-pane-${i}`} {...spot(i)} couple={couples[i]} next={i === couples.length} />
          ))}
          <path d={`M280 ${TOP}V${bottom}` + Array.from({ length: rows }, (_, r) => `M30 ${TOP + r * PANE_H}H530`).join("")} stroke={LEAD} strokeWidth="8" />
        </g>
        <path d={glass} fill="none" stroke={LEAD} strokeWidth="10" />
        {couples[chosen] && (
          <rect x={spot(chosen).x + 6} y={spot(chosen).y + 6} width={PANE_W - 12} height={PANE_H - 12} rx="4" fill="none" stroke="#fff" strokeWidth="5" />
        )}
      </svg>
      {couples.map((c, i) => (
        <button key={i} type="button" aria-pressed={i === chosen} aria-label={`Read the story of ${coupleName(c)}`} onClick={() => onChoose(i)} className={ring} style={over(i)} />
      ))}
      <Link href="/marriage-ledger/share" aria-label="Your names here: share your story" className={ring} style={over(couples.length)} />
    </div>
  );
}
