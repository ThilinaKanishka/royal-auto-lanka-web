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
