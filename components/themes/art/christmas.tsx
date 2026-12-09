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
