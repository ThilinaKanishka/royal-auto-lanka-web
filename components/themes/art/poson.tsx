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
