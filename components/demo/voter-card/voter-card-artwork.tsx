export function VoterCardArtwork({ dark = false }: { dark?: boolean }) {
  return (
    <svg
      viewBox="0 0 860 542"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id={dark ? "vc-grid-dark" : "vc-grid"} width="42" height="42" patternUnits="userSpaceOnUse">
          <path d="M21 0 42 21 21 42 0 21Z" fill="none" stroke="currentColor" strokeWidth="0.75" />
          <circle cx="21" cy="21" r="2" fill="currentColor" />
        </pattern>
        <linearGradient id={dark ? "vc-wave-dark" : "vc-wave"} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="currentColor" stopOpacity=".04" />
          <stop offset=".52" stopColor="currentColor" stopOpacity=".28" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".03" />
        </linearGradient>
      </defs>
      <rect width="860" height="542" fill={`url(#${dark ? "vc-grid-dark" : "vc-grid"})`} opacity={dark ? ".18" : ".13"} />
      {[0, 1, 2, 3, 4].map((line) => (
        <path
          key={line}
          d={`M-70 ${390 + line * 18} C 150 ${245 + line * 10}, 365 ${520 - line * 13}, 925 ${170 + line * 22}`}
          fill="none"
          stroke={`url(#${dark ? "vc-wave-dark" : "vc-wave"})`}
          strokeWidth={line === 2 ? 2 : 1}
        />
      ))}
      <path d="M675 -55 940 210 700 450 520 270Z" fill="none" stroke="currentColor" strokeWidth="1.2" opacity=".15" />
      <path d="M714 -37 916 166 685 397 564 276Z" fill="none" stroke="currentColor" strokeWidth="1" opacity=".11" />
    </svg>
  );
}

export function SimulationEmblem({ compact = false }: { compact?: boolean }) {
  return (
    <span className={compact ? "voter-emblem voter-emblem--compact" : "voter-emblem"} aria-hidden="true">
      <svg viewBox="0 0 48 48">
        <path d="M24 3 42 13v22L24 45 6 35V13Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <path d="m24 10 11 6v16l-11 6-11-6V16Z" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <path d="M16 24h16M24 13v22" stroke="currentColor" strokeWidth="1" opacity=".7" />
        <circle cx="24" cy="24" r="4.5" fill="currentColor" />
      </svg>
    </span>
  );
}
