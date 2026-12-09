/** Clay oil lamp (pahana) with a flickering flame. Shared by Vesak and Poson. */
export function Pahana({ className, id }: { className?: string; id: string }) {
  return (
    <svg viewBox="0 0 64 52" className={className} aria-hidden>
      <defs>
        <radialGradient id={`${id}-glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffd98a" stopOpacity=".55" />
          <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${id}-flame`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ff8a1f" />
          <stop offset=".45" stopColor="#ffc94a" />
          <stop offset="1" stopColor="#fff4c4" />
        </linearGradient>
        <linearGradient id={`${id}-clay`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b4683b" />
          <stop offset="1" stopColor="#6e3517" />
        </linearGradient>
      </defs>
      <circle className="pahana-glow" cx="50" cy="16" r="15" fill={`url(#${id}-glow)`} />
      {/* bowl with a pinched spout on the right */}
      <path d="M4 30c3 13 34 15 44 4l12-7c-5-.6-10 0-13 1.6C42 25 10 25 4 30Z" fill={`url(#${id}-clay)`} />
      <ellipse cx="26" cy="29.5" rx="22" ry="4.6" fill="#c27846" />
      <ellipse cx="26" cy="29.8" rx="17.5" ry="3" fill="#3b1d0c" />
      <path d="M8 38c10 5 28 5 38-2" stroke="#8a4622" strokeWidth="1" fill="none" opacity=".6" />
      {/* wick and flame */}
      <path d="M52 27.5l3-2.5" stroke="#2a1608" strokeWidth="1.6" strokeLinecap="round" />
      <g className="pahana-flame">
        <path d="M55 25c-4.4-4-4.6-9.6 0-17 4.6 7.4 4.4 13 0 17Z" fill={`url(#${id}-flame)`} />
        <path d="M55 24c-1.6-1.8-1.7-4.2 0-7 1.7 2.8 1.6 5.2 0 7Z" fill="#fffbe8" opacity=".9" />
      </g>
    </svg>
  );
}
