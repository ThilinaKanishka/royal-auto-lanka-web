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
