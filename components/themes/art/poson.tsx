/** Built-in Poson drawings (used when /public/themes/poson/ has no file). Never any image of the Buddha. */

export function FullMoon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs>
        <radialGradient id="poson-moon" cx="42%" cy="40%" r="62%">
          <stop offset="0" stopColor="#fffdf4" />
          <stop offset=".7" stopColor="#efe9d6" />
          <stop offset="1" stopColor="#d9d2bb" />
        </radialGradient>
      </defs>
      <circle cx="50" cy="50" r="46" fill="url(#poson-moon)" />
      <g fill="#cfc7ad" opacity=".22">
        <circle cx="36" cy="38" r="7" />
        <circle cx="62" cy="30" r="5" />
        <circle cx="60" cy="60" r="8.5" />
        <circle cx="34" cy="66" r="5.5" />
        <circle cx="74" cy="48" r="4" />
      </g>
    </svg>
  );
}

/**
 * Mihintale at night: the rocky hill with the Mahaseya dagoba on its summit
 * and the Aradhana Gala outcrop, as a soft silhouette.
 */
export function Mihintale({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 600 170" preserveAspectRatio="xMidYMax meet" className={className} aria-hidden>
      <defs>
        <linearGradient id="poson-hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1f2a36" />
          <stop offset="1" stopColor="#0f151b" />
        </linearGradient>
      </defs>
      {/* hill */}
      <path
        d="M0 170V150c40-6 80-14 120-26 30-9 52-22 78-34 18-8 34-12 50-18 14-6 26-12 40-14l14-2h24c16 2 30 8 44 16 18 10 30 14 48 16l12-8 8-14 10-6 8 4 6 14 10 10c18 8 30 18 50 28 26 14 50 22 78 30v24Z"
        fill="url(#poson-hill)"
      />
      <path d="M120 124c30-9 52-22 78-34 18-8 34-12 50-18 14-6 26-12 40-14l14-2h24c16 2 30 8 44 16" stroke="#d8dfe9" strokeOpacity=".22" strokeWidth="1.4" fill="none" />
      <path d="M420 106l12-8 8-14 10-6 8 4 6 14 10 10" stroke="#d8dfe9" strokeOpacity=".2" strokeWidth="1.2" fill="none" />
      {/* Mahaseya dagoba on the summit, softly moonlit */}
      <g fill="#c9d1dc" fillOpacity=".5">
        <rect x="282" y="52" width="48" height="5" rx="1" />
        <path d="M286 53a20 20 0 0 1 40 0Z" />
        <rect x="300" y="27" width="12" height="7" />
        <path d="M303 27 306 6l3 21Z" />
      </g>
    </svg>
  );
}

/** White round Poson lantern with paper tails (same 180 × 397 shape as poson-lantern.webp). */
export function PosonLantern({ id, className }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 180 397" className={className} aria-hidden>
      <defs>
        <radialGradient id={`${id}-in`} cx="50%" cy="50%" r="55%">
          <stop offset="0" stopColor="#fffbea" />
          <stop offset=".55" stopColor="#f6efdf" />
          <stop offset="1" stopColor="#e3d8c2" />
        </radialGradient>
      </defs>
      <path d="M90 4c-8 0-8 14 0 14s8-14 0-14ZM90 18v42" stroke="#c9b48a" strokeWidth="2.4" fill="none" />
      <circle cx="90" cy="146" r="88" fill={`url(#${id}-in)`} stroke="#d8c9a6" strokeWidth="2" />
      <path d="M2 146h176M14 102h152M14 190h152M90 58v176M48 70c-20 46-20 106 0 152M132 70c20 46 20 106 0 152" stroke="#d8c9a6" strokeWidth="1.6" fill="none" />
      <path d="M56 226h68l-4 10H60Z" fill="#efe6d2" stroke="#d8c9a6" strokeWidth="1.4" />
      <g stroke="#f7f2e6" strokeWidth="4" strokeLinecap="round" fill="none" opacity=".95">
        {[64, 74, 84, 96, 106, 116].map((x, i) => (
          <path key={x} d={`M${x} 236c-4 ${30 + (i % 3) * 8} 4 ${70 + (i % 2) * 20} 0 ${120 + (i % 3) * 14}`} />
        ))}
      </g>
    </svg>
  );
}

/** Small dansala (alms hall) for the greeting banner: thatched roof, lanterns and a serving table. */
export function DansalaIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 42 29" className={className} aria-hidden>
      <path d="M2 11 21 2l19 9Z" fill="#b8925a" stroke="#7d5a2c" strokeWidth=".8" strokeLinejoin="round" />
      <path d="M6 11v15M36 11v15" stroke="#7d5a2c" strokeWidth="1.4" />
      <path d="M5 11h32" stroke="#e9d9a8" strokeWidth="1" />
      <g fill="#fff6dd">
        <circle cx="13" cy="14" r="1.8" />
        <circle cx="21" cy="14.5" r="1.8" />
        <circle cx="29" cy="14" r="1.8" />
      </g>
      <path d="M9 20h24v1.6H9ZM11 21.6v4.4M31 21.6v4.4" stroke="#8a6a3a" strokeWidth="1.2" fill="#8a6a3a" />
      <g fill="#c8ccd0">
        <rect x="12" y="16.5" width="5" height="3.5" rx="1" />
        <rect x="19" y="16.5" width="5" height="3.5" rx="1" />
        <rect x="26" y="17" width="4" height="3" rx="1" />
      </g>
      <path d="M1 27.5h40" stroke="#a88a5c" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}
