/** Built-in drawings for Christmas (used when /public/themes/christmas/ has no file). */
export function SantaHat({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 48" className={className} aria-hidden>
      <path d="M8 36C12 20 22 8 38 6c8-1 14 4 16 12 1 4 0 8-2 10-1-5-4-9-9-9-8 0-14 8-16 17Z" fill="#b8232f" />
      <path d="M38 6c8-1 14 4 16 12 .6 2.4.5 4.6 0 6.4C51 15 45 10 38 10c-8 0-16 7-21 17 4-11 11-20 21-21Z" fill="#d93a44" opacity=".55" />
      <circle cx="53" cy="30" r="5.5" fill="#f6f1e6" />
      <rect x="4" y="33" width="34" height="10" rx="5" fill="#f6f1e6" />
      <rect x="6" y="34.5" width="30" height="3" rx="1.5" fill="#fff" opacity=".7" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Canvas fallbacks (SVG text, turned into images): same proportions as the
// owner's files so positions such as the SUV's rear wheel line up.
// ---------------------------------------------------------------------------

/** Santa's sleigh and two reindeer, facing right. 640 × 261. */
export const SLEIGH_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 261">
<g fill="none" stroke="#c9a86a" stroke-width="3"><path d="M215 150 C300 140 380 130 470 120"/><path d="M215 160 C300 150 380 140 470 130"/></g>
<g fill="#8a5a33"><ellipse cx="420" cy="120" rx="48" ry="20"/><ellipse cx="560" cy="100" rx="48" ry="20"/>
<path d="M455 108l22-18 12 6-14 20z"/><path d="M595 88l22-18 12 6-14 20z"/></g>
<g stroke="#6e4526" stroke-width="7" stroke-linecap="round"><path d="M392 134l-14 40M412 138l-4 42M440 134l16 36M452 128l26 28"/><path d="M532 114l-18 38M552 118l-6 40M580 114l18 34M592 108l28 22"/></g>
<g stroke="#7a5a3a" stroke-width="4" fill="none" stroke-linecap="round"><path d="M482 92l-8-26m4 12l-14-8m22-6l10-22m-6 12l14-6"/><path d="M622 72l-8-26m4 12l-14-8m22-6l10-22m-6 12l14-6"/></g>
<circle cx="490" cy="104" r="5" fill="#e0414b"/><circle cx="630" cy="84" r="5" fill="#e0414b"/>
<path d="M30 120 C30 90 60 80 90 92 L200 120 C222 126 228 150 214 170 L190 198 L60 198 C40 198 30 160 30 120Z" fill="#b8232f"/>
<path d="M44 140 L210 140" stroke="#d4a94f" stroke-width="5"/>
<path d="M20 222 C60 230 180 230 230 214 C250 206 256 192 248 182" fill="none" stroke="#d4a94f" stroke-width="7" stroke-linecap="round"/>
<path d="M70 198v24M180 198v22" stroke="#d4a94f" stroke-width="5"/>
<circle cx="110" cy="70" r="26" fill="#f1d4b8"/><path d="M84 66 C88 30 132 30 138 62Z" fill="#c8323c"/><circle cx="140" cy="46" r="7" fill="#fff"/>
<path d="M88 78 C92 104 128 104 134 78Z" fill="#fff"/><rect x="80" y="92" width="62" height="34" rx="10" fill="#c8323c"/>
<rect x="40" y="96" width="34" height="26" rx="4" fill="#3f8f5a"/><rect x="52" y="78" width="26" height="22" rx="4" fill="#d4a94f"/>
</svg>`;

/** White SUV with a small tree tied on the roof, facing right. 440 × 232. */
export const SUV_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 440 232">
<path d="M150 40 L300 40 L300 54 L150 54Z" fill="#2f6b3f"/><path d="M140 46 C180 10 270 10 312 46Z" fill="#3f8f5a"/>
<path d="M200 22v32M250 22v32" stroke="#c8323c" stroke-width="6"/>
<path d="M20 120 L34 76 C40 62 52 58 66 58 L300 58 C318 58 330 66 342 80 L372 112 L412 122 C424 126 430 136 430 150 L430 178 C430 186 424 190 416 190 L24 190 C14 190 10 184 10 176 L10 138 C10 128 14 122 20 120Z" fill="#eef1f3"/>
<path d="M54 74 L120 74 L120 116 L40 116Z M134 74 L220 74 L220 116 L134 116Z M234 74 L300 74 C312 74 320 80 328 90 L346 116 L234 116Z" fill="#26313a"/>
<path d="M10 150 H430" stroke="#c9d0d6" stroke-width="3"/><rect x="396" y="132" width="30" height="10" rx="4" fill="#f5e7b8"/><rect x="12" y="130" width="16" height="12" rx="3" fill="#c8323c"/>
<circle cx="88" cy="190" r="34" fill="#1c2226"/><circle cx="88" cy="190" r="17" fill="#9aa3a9"/>
<circle cx="350" cy="190" r="34" fill="#1c2226"/><circle cx="350" cy="190" r="17" fill="#9aa3a9"/>
</svg>`;

/** Glass bauble with a gold cap. 120 × 151, the ball centred low like the owner's files. */
export function Ornament({ colour, className }: { colour: "red" | "gold" | "silver"; className?: string }) {
  const c = { red: ["#ff6b6b", "#c8232f", "#6e0f16"], gold: ["#fff0b3", "#d4a94f", "#7a5a1c"], silver: ["#ffffff", "#c9d0d6", "#5e676d"] }[colour];
  const id = `orn-${colour}`;
  return (
    <svg viewBox="0 0 120 151" className={className} aria-hidden>
      <defs>
        <radialGradient id={id} cx="38%" cy="34%" r="70%">
          <stop offset="0" stopColor={c[0]} />
          <stop offset=".55" stopColor={c[1]} />
          <stop offset="1" stopColor={c[2]} />
        </radialGradient>
      </defs>
      <circle cx="60" cy="6" r="5" fill="none" stroke="#c9a86a" strokeWidth="2.5" />
      <rect x="46" y="10" width="28" height="18" rx="3" fill="#d4a94f" />
      <circle cx="60" cy="92" r="56" fill={`url(#${id})`} />
      <ellipse cx="40" cy="70" rx="12" ry="18" fill="#fff" opacity=".35" transform="rotate(30 40 70)" />
    </svg>
  );
}

/** Small decorated tree with a star on top. 260 × 368. */
export function ChristmasTree({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 260 368" className={className} aria-hidden>
      <path d="M130 30 L200 140 H170 L222 230 H186 L246 320 H14 L74 230 H38 L90 140 H60Z" fill="#2f6b3f" />
      <path d="M130 30 L150 62 L110 62Z" fill="#3f8f5a" />
      <path d="M70 180 C110 200 160 196 196 170M52 270 C110 300 170 296 214 262" stroke="#d4a94f" strokeWidth="5" fill="none" />
      <path d="M112 320 h36 v22 h-36Z" fill="#6e4526" />
      <path d="M92 340 h76 l-8 22 h-60Z" fill="#d4a94f" />
      <path d="M130 2 l7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2Z" fill="#f2c14e" />
    </svg>
  );
}
