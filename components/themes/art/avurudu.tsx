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
