/** Built-in drawings for the Sinhala and Tamil New Year (used when /public/themes/avurudu/ has no file). */
type P = { className?: string };

/** Raban (flat drum), seen from the side. */
export function RabanIcon({ className }: P) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M3 13v5c0 3.3 5.8 6 13 6s13-2.7 13-6v-5" fill="#a8322a" stroke="#6b2a10" strokeWidth="1.4" />
      <path d="M6 19.6l3-4.2M11 21.4l2-5M16 22v-5M21 21.4l-2-5M26 19.6l-3-4.2" stroke="#f2c14e" strokeWidth="1.2" strokeLinecap="round" />
      <ellipse cx="16" cy="13" rx="13" ry="6" fill="#f1dfbd" stroke="#6b2a10" strokeWidth="1.4" />
      <ellipse cx="16" cy="13" rx="8" ry="3.4" fill="none" stroke="#c99a5b" strokeWidth=".8" />
    </svg>
  );
}

/** Kevum (oil cake) with its little top knot. */
export function KevumIcon({ className }: P) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <path d="M4 20.5c0-5 5.4-8 12-8s12 3 12 8c0 2.4-5.4 4.4-12 4.4S4 22.9 4 20.5Z" fill="#8d4f17" />
      <ellipse cx="16" cy="18.6" rx="9.5" ry="3.6" fill="#c4823a" />
      <path d="M13.2 15.5c.2-4 1.4-7.2 2.8-9.5 1.4 2.3 2.6 5.5 2.8 9.5-1 .6-4.6.6-5.6 0Z" fill="#a9661f" />
      <path d="M15.2 9.5c.3-1.2.5-2 .8-2.6" stroke="#e0a75a" strokeWidth=".9" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Asian koel (koha), male: glossy blue-black, red eye, pale green bill and a
 * long tail. Faces right. The wings flap with CSS (.koha-wing in avurudu.css).
 */
export function KohaBird({ className }: P) {
  return (
    <svg viewBox="0 0 120 60" className={className} aria-hidden>
      {/* tail */}
      <path d="M44 32 6 38c-2 .4-2 2.6 0 2.8l40-2.2Z" fill="#141a2b" />
      <path d="M44 33 10 44c-1.6.6-1 2.6.6 2.4L47 37Z" fill="#0e1322" />
      {/* far wing */}
      <g className="koha-wing koha-wing-back">
        <path d="M62 30c-6-10-16-20-30-24 6 8 12 18 22 26Z" fill="#0b0f1c" />
      </g>
      {/* body */}
      <path d="M40 33c4-8 18-12 34-10 8 1 13 4 16 8-6 5-18 9-32 9-9 0-15-2-18-7Z" fill="#182038" />
      <path d="M48 37c8 2 22 1 34-4-6 6-18 9-30 8Z" fill="#0d1222" />
      {/* head */}
      <circle cx="92" cy="27" r="9" fill="#1a2440" />
      <path d="M99 25.5 113 28l-14 3.2Z" fill="#b9c79a" />
      <path d="M99 28.4 112.4 28 99 31.2Z" fill="#94a67a" />
      <circle cx="94.5" cy="25.2" r="2.3" fill="#c3202a" />
      <circle cx="94.8" cy="25" r=".9" fill="#1a0505" />
      <path d="M86 22c3-2 8-2 11 0" stroke="#3a4a78" strokeWidth="1" fill="none" opacity=".7" />
      {/* near wing */}
      <g className="koha-wing koha-wing-front">
        <path d="M66 29c-4-12-14-24-32-29 8 10 14 22 24 32 3 2 6 1 8-3Z" fill="#20294a" />
        <path d="M62 27c-4-8-10-16-20-22" stroke="#34416e" strokeWidth="1.1" fill="none" />
      </g>
    </svg>
  );
}

/** Avurudu kevili: a woven tray of sweets on a banana leaf. 280 × 206. */
export function KeviliIcon({ className }: P) {
  return (
    <svg viewBox="0 0 280 206" className={className} aria-hidden>
      <ellipse cx="140" cy="108" rx="134" ry="92" fill="#c99a5b" />
      <ellipse cx="140" cy="104" rx="118" ry="78" fill="#3f8f3a" />
      <circle cx="80" cy="80" r="22" fill="#8d4f17" />
      <circle cx="122" cy="66" r="20" fill="#9a5a1c" />
      <circle cx="96" cy="130" r="24" fill="#d4a94f" stroke="#a8792c" strokeWidth="5" />
      <rect x="150" y="56" width="58" height="24" rx="10" fill="#f1e3d0" transform="rotate(-20 179 68)" />
      <path d="M190 90c20-20 44-22 52-12-12 6-32 18-52 12Z" fill="#f2c94c" />
      <rect x="160" y="112" width="26" height="22" rx="3" fill="#f7f3ea" />
      <rect x="190" y="118" width="26" height="22" rx="3" fill="#f7f3ea" />
      <ellipse cx="150" cy="150" rx="18" ry="12" fill="#b8742a" />
    </svg>
  );
}

/** Kiri ithiruma: a clay pot of milk boiling over on a hearth with fire. 191 × 260. */
export function KiriPot({ className }: P) {
  return (
    <svg viewBox="0 0 191 260" className={className} aria-hidden>
      <path d="M20 150h151l-6 96H26Z" fill="#8a4a26" />
      <path d="M58 190h75l-6 56H64Z" fill="#2a1208" />
      <path d="M70 240c4-26 14-36 18-50 6 16 10 22 14 10 8 14 14 26 18 40Z" fill="#ff9a2e" />
      <path d="M84 240c2-14 8-20 10-28 4 10 8 16 10 28Z" fill="#ffe08a" />
      <path d="M50 244l90-12M54 232l84 14" stroke="#6e3a1c" strokeWidth="8" strokeLinecap="round" />
      <path d="M40 36c-14 20-22 50-14 82 8 30 34 44 70 44s62-14 70-44c8-32 0-62-14-82Z" fill="#b8643a" />
      <ellipse cx="96" cy="34" rx="62" ry="16" fill="#a0532b" />
      <ellipse cx="96" cy="32" rx="52" ry="11" fill="#fbf7ee" />
      <path d="M44 36c-2 16 4 30 2 46 6-10 4-22 10-30 0 20 6 30 4 40 8-14 6-30 10-42M140 38c4 12 2 26 6 36 2-12 4-20 0-34" stroke="#fbf7ee" strokeWidth="7" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Onchilla: a rope swing hanging from a branch. 245 × 340 (branch in the top 17%). */
export function OnchillaArt({ className }: P) {
  return (
    <svg viewBox="0 0 245 340" className={className} aria-hidden>
      <path d="M0 40c40-12 90-18 130-14 40 4 80 10 115 4l-2 14c-34 6-76 0-114-4-38-4-86 0-129 12Z" fill="#6e4526" />
      <path d="M70 26c-6-12 2-24 14-24-2 10-6 18-14 24ZM180 34c10-10 24-8 30 2-12 4-22 2-30-2Z" fill="#4f8a3a" />
      <path d="M70 40v250M180 44v246" stroke="#c9a86a" strokeWidth="6" />
      <path d="M70 80l-12 22M70 140l12 20M180 100l12 20M180 160l-12 22" stroke="#b9c46a" strokeWidth="5" strokeLinecap="round" />
      <rect x="40" y="284" width="170" height="18" rx="4" fill="#9a6a3a" />
      <path d="M44 302l6 18 6-18 6 18 6-18 6 18 6-18 6 18 6-18 6 18 6-18 6 18 6-18 6 18 6-18 6 18 6-18 6 18 6-18 6 18 6-18 6 18 6-18 6 18 6-18 6 18 6-18 6 18 6-18" stroke="#d9cf7a" strokeWidth="3" fill="none" />
    </svg>
  );
}
