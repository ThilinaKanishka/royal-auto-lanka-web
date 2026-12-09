/**
 * Built-in Vesak lantern drawings (used when /public/themes/vesak/ has no file).
 * Soft paper colours lit from inside. Never any image of the Buddha.
 */
export type LanternColours = { paper: string; trim: string; tail: string };

export const LANTERN_COLOURS: LanternColours[] = [
  { paper: "#f4b6c2", trim: "#f9e2a6", tail: "#fbd3dc" },
  { paper: "#a8d5e2", trim: "#fbe7c6", tail: "#cfe9f1" },
  { paper: "#f7c59f", trim: "#fff1c9", tail: "#fbdcc4" },
  { paper: "#c9b8e6", trim: "#f9e2a6", tail: "#e2d8f3" },
  { paper: "#b8e0c4", trim: "#fde2e4", tail: "#d8efdf" },
  { paper: "#f9e2a6", trim: "#f4b6c2", tail: "#fcefc9" },
];

const Tails = ({ points, colour, len }: { points: [number, number][]; colour: string; len: number }) => (
  <g opacity=".85">
    {points.map(([x, y], i) => (
      <path
        key={i}
        d={`M${x} ${y}c-3 ${len * 0.25} 3 ${len * 0.5} 0 ${len * 0.75}s2 ${len * 0.2} 0 ${len * 0.25}`}
        stroke={i % 2 ? colour : "#fff6e0"}
        strokeWidth="2.2"
        fill="none"
        strokeLinecap="round"
      />
    ))}
  </g>
);

/** Atapattam kuduwa: the traditional octagonal lantern (front view). */
export function OctagonLantern({ c, id, className }: { c: LanternColours; id: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 210" className={className} aria-hidden>
      <defs>
        <radialGradient id={`${id}-in`} cx="50%" cy="48%" r="60%">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset=".45" stopColor={c.paper} stopOpacity=".95" />
          <stop offset="1" stopColor={c.paper} stopOpacity=".75" />
        </radialGradient>
      </defs>
      <path d="M50 0v12" stroke="#d9c7a0" strokeWidth="1.2" />
      <rect x="44" y="11" width="12" height="5" rx="1.5" fill={c.trim} />
      <path d="M50 16 18 44v46l32 28 32-28V44Z" fill={`url(#${id}-in)`} stroke={c.trim} strokeWidth="2" strokeLinejoin="round" />
      <path d="M18 44h64M18 90h64M34 30v74M50 16v102M66 30v74" stroke={c.trim} strokeWidth="1.1" opacity=".8" />
      {/* paper frills along the middle */}
      <path d="M18 44l4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5M18 90l4-5 4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5 4 5 4-5 4 5" stroke={c.trim} strokeWidth="1.3" fill="none" />
      <Tails points={[[18, 90], [30, 101], [50, 118], [70, 101], [82, 90]]} colour={c.tail} len={86} />
    </svg>
  );
}

/** Tharu kuduwa: an eight-pointed star lantern with paper tails. */
export function StarLantern({ c, id, className }: { c: LanternColours; id: string; className?: string }) {
  const cx = 60;
  const cy = 62;
  const pts = Array.from({ length: 16 }, (_, i) => {
    const r = i % 2 ? 21 : 46;
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");
  return (
    <svg viewBox="0 0 120 210" className={className} aria-hidden>
      <defs>
        <radialGradient id={`${id}-in`} cx="50%" cy="50%" r="55%">
          <stop offset="0" stopColor="#fffaf0" />
          <stop offset=".4" stopColor={c.paper} stopOpacity=".95" />
          <stop offset="1" stopColor={c.paper} stopOpacity=".8" />
        </radialGradient>
      </defs>
      <path d="M60 0v16" stroke="#d9c7a0" strokeWidth="1.2" />
      <polygon points={pts} fill={`url(#${id}-in)`} stroke={c.trim} strokeWidth="2" strokeLinejoin="round" />
      <circle cx={cx} cy={cy} r="12" fill="none" stroke={c.trim} strokeWidth="1.4" opacity=".9" />
      <Tails points={[[44, 100], [52, 104], [60, 108], [68, 104], [76, 100]]} colour={c.tail} len={92} />
    </svg>
  );
}
