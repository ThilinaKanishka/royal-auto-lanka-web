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

/** Bucket lantern: a paper drum with frills top and bottom and long ribbon tails. */
export function BucketLantern({ c, id, className }: { c: LanternColours; id: string; className?: string }) {
  const frill = (y: number, dir: number) =>
    `M15 ${y}` + Array.from({ length: 14 }, () => `l2.5 ${dir * 4}l2.5 ${-dir * 4}`).join("");
  return (
    <svg viewBox="0 0 100 210" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}-in`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor={c.paper} stopOpacity=".8" />
          <stop offset=".5" stopColor="#fffaf0" />
          <stop offset="1" stopColor={c.paper} stopOpacity=".8" />
        </linearGradient>
      </defs>
      <path d="M50 0v12M50 12 18 38M50 12l32 26M50 12v26" stroke="#d9c7a0" strokeWidth="1.1" fill="none" />
      <circle cx="50" cy="12" r="2.4" fill="none" stroke="#d9c7a0" strokeWidth="1.2" />
      <path d="M15 40h70l-7 62H22Z" fill={`url(#${id}-in)`} stroke={c.trim} strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M32 40l2 62M50 40v62M68 40l-2 62" stroke={c.trim} strokeWidth="1" opacity=".75" />
      <path d={frill(40, -1)} stroke={c.trim} strokeWidth="1.4" fill="none" />
      <path d="M22 102h56l4 7H18Z" fill={c.trim} opacity=".9" />
      <Tails points={[[22, 108], [32, 109], [42, 109], [50, 109], [58, 109], [68, 109], [78, 108]]} colour={c.tail} len={92} />
    </svg>
  );
}

/** Lotus in bloom with two round leaves (bottom-left corner). */
export function LotusArt({ className }: { className?: string }) {
  const petal = (rot: number, len: number, fill: string, key: string) => (
    <path
      key={key}
      d={`M0 0C-${len * 0.36} -${len * 0.25} -${len * 0.3} -${len * 0.8} 0 -${len}C${len * 0.3} -${len * 0.8} ${len * 0.36} -${len * 0.25} 0 0Z`}
      transform={`translate(160 128) rotate(${rot})`}
      fill={fill}
      stroke="#e7a3b8"
      strokeWidth=".8"
    />
  );
  return (
    <svg viewBox="0 0 320 274" className={className} aria-hidden>
      <defs>
        <linearGradient id="vk-lotus-p" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#fff7f8" />
          <stop offset="1" stopColor="#f4a9bf" />
        </linearGradient>
        <radialGradient id="vk-lotus-leaf" cx="50%" cy="40%" r="60%">
          <stop offset="0" stopColor="#7fae6a" />
          <stop offset="1" stopColor="#3f6e3c" />
        </radialGradient>
      </defs>
      <path d="M160 140c-2 50 0 90 2 134" stroke="#5d8a4b" strokeWidth="5" fill="none" />
      <ellipse cx="78" cy="200" rx="76" ry="44" fill="url(#vk-lotus-leaf)" transform="rotate(-12 78 200)" />
      <ellipse cx="248" cy="208" rx="64" ry="36" fill="url(#vk-lotus-leaf)" transform="rotate(10 248 208)" />
      {[-70, -42, 42, 70].map((r, i) => petal(r, 96, "url(#vk-lotus-p)", `b${i}`))}
      {[-18, 18].map((r, i) => petal(r, 118, "url(#vk-lotus-p)", `m${i}`))}
      <ellipse cx="160" cy="92" rx="24" ry="12" fill="#f6d25a" />
      {[-54, -28, 0, 28, 54].map((r, i) => petal(r, 82, "url(#vk-lotus-p)", `f${i}`))}
    </svg>
  );
}

/** Falling lotus petals, drawn onto the canvas: soft pink and white. */
const petalSvg = (base: string, tip: string, edge: string) =>
  `<svg xmlns='http://www.w3.org/2000/svg' width='40' height='70' viewBox='0 0 40 70'><defs><linearGradient id='g' x1='0' y1='1' x2='0' y2='0'><stop offset='0' stop-color='${base}'/><stop offset='1' stop-color='${tip}'/></linearGradient></defs><path d='M20 68C6 56 2 30 12 10C15 4 18 1 20 0C22 1 25 4 28 10C38 30 34 56 20 68Z' fill='url(#g)' stroke='${edge}' stroke-width='1'/><path d='M20 64C18 44 18 22 20 6' stroke='rgba(255,255,255,.55)' stroke-width='1.2' fill='none'/></svg>`;

export const PETAL_SVGS = [
  petalSvg("#fff4f6", "#f2a2bb", "rgba(214,120,150,.35)"),
  petalSvg("#fffaf3", "#fbe1e8", "rgba(220,170,180,.35)"),
];
