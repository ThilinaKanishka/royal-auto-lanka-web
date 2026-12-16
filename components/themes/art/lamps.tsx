/**
 * Clay oil lamp (pahana). Shared by Vesak and Poson. The flame and its glow
 * are drawn separately by LampRow (so the same flame works on the owner's
 * image); PAHANA_FLAME_AT says where the wick is on this drawing.
 */
export const PAHANA_FLAME_AT = { x: 86, y: 48 };

export function Pahana({ className, id }: { className?: string; id: string }) {
  return (
    <svg viewBox="0 0 64 52" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}-clay`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b4683b" />
          <stop offset="1" stopColor="#6e3517" />
        </linearGradient>
      </defs>
      {/* bowl with a pinched spout on the right */}
      <path d="M4 30c3 13 34 15 44 4l12-7c-5-.6-10 0-13 1.6C42 25 10 25 4 30Z" fill={`url(#${id}-clay)`} />
      <ellipse cx="26" cy="29.5" rx="22" ry="4.6" fill="#c27846" />
      <ellipse cx="26" cy="29.8" rx="17.5" ry="3" fill="#3b1d0c" />
      <path d="M8 38c10 5 28 5 38-2" stroke="#8a4622" strokeWidth="1" fill="none" opacity=".6" />
      {/* wick */}
      <path d="M52 27.5l3-2.5" stroke="#2a1608" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Standing brass lamp (Poson, centre of the lamp row). Same 95 × 220 shape as
 * brass-pahana.webp, with the two wicks at the bowl's tips (BRASS_FLAMES_AT)
 * so the code-drawn flames sit right on either one.
 */
export const BRASS_FLAMES_AT = [
  { x: 12.6, y: 26 },
  { x: 90.5, y: 26 },
];

export function BrassPahana({ className, id }: { className?: string; id: string }) {
  return (
    <svg viewBox="0 0 95 220" className={className} aria-hidden>
      <defs>
        <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8a6420" />
          <stop offset=".35" stopColor="#f1cf7a" />
          <stop offset=".6" stopColor="#c99a3c" />
          <stop offset="1" stopColor="#7a561a" />
        </linearGradient>
      </defs>
      <g fill={`url(#${id}-brass)`}>
        {/* finial */}
        <path d="M47.5 2c3 6 5 12 3 18h-6c-2-6 0-12 3-18Z" />
        <ellipse cx="47.5" cy="24" rx="6" ry="3" />
        <path d="M44 27h7l2 14h-11Z" />
        <ellipse cx="47.5" cy="43" rx="9" ry="3.5" />
        {/* bowl with a wick at each tip */}
        <path d="M9 55c10 2 24 3 38.5 3S76 57 88 55c-3 8-16 12-40.5 12S12 63 9 55Z" />
        <ellipse cx="47.5" cy="56" rx="38" ry="3.2" fill="#5a3f12" opacity=".55" />
        {/* stem */}
        <path d="M44 67h7l1.5 22h-10Z" />
        <ellipse cx="47.5" cy="92" rx="8" ry="4" />
        <path d="M43 95h9l-1 44h-7Z" />
        <ellipse cx="47.5" cy="142" rx="9" ry="4.5" />
        <path d="M42 146h11l2 34h-15Z" />
        <ellipse cx="47.5" cy="183" rx="12" ry="5" />
        {/* base plate */}
        <path d="M14 205c4-8 18-12 33.5-12S77 197 81 205Z" />
        <ellipse cx="47.5" cy="207" rx="40" ry="8" />
      </g>
      <path d="M12 57l2-2M84 55l2 2" stroke="#2a1608" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
