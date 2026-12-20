export function VoterCardArtwork({ dark = false }: { dark?: boolean }) {
  const prefix = dark ? "vcd" : "vcl";
  return (
    <svg
      viewBox="0 0 860 542"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* Subtle geometric diamond lattice inspired by West African woven textiles */}
        <pattern
          id={`${prefix}-lattice`}
          width="48"
          height="48"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M24 0 48 24 24 48 0 24Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.45"
          />
          <path
            d="M24 10 38 24 24 38 10 24Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="0.3"
            opacity="0.55"
          />
        </pattern>

        {/* Fine rosette lathe fade */}
        <radialGradient id={`${prefix}-fade`} cx="82%" cy="54%" r="64%">
          <stop offset="0%" stopColor="currentColor" stopOpacity={dark ? "0.28" : "0.18"} />
          <stop offset="55%" stopColor="currentColor" stopOpacity={dark ? "0.12" : "0.08"} />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </radialGradient>

        {/* Delicate horizontal guilloche flow */}
        <linearGradient id={`${prefix}-flow`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0" />
          <stop offset="32%" stopColor="currentColor" stopOpacity={dark ? "0.24" : "0.16"} />
          <stop offset="78%" stopColor="currentColor" stopOpacity={dark ? "0.18" : "0.12"} />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
        </linearGradient>

        {/* Subtle matte polycarbonate grain */}
        <filter id={`${prefix}-grain`} x="0%" y="0%" width="100%" height="100%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.92"
            numOctaves="2"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
      </defs>

      {/* Faint textile lattice across the card field */}
      <rect
        width="860"
        height="542"
        fill={`url(#${prefix}-lattice)`}
        opacity={dark ? "0.11" : "0.075"}
      />

      {/* Precision concentric geometric guilloche motif (right side) */}
      <g
        fill="none"
        stroke={`url(#${prefix}-fade)`}
        strokeWidth="0.65"
        transform="translate(705, 290)"
      >
        {[72, 98, 124, 150, 176, 202, 228, 254, 280, 306].map((r, i) => (
          <circle key={r} r={r} strokeDasharray={i % 2 === 0 ? undefined : "3 4"} />
        ))}
        {[0, 30, 60, 90, 120, 150].map((angle) => (
          <ellipse
            key={angle}
            rx="210"
            ry="82"
            transform={`rotate(${angle})`}
            strokeWidth="0.45"
          />
        ))}
      </g>

      {/* Sweeping engraved security lines */}
      <g fill="none" stroke={`url(#${prefix}-flow)`}>
        {[0, 1, 2, 3, 4, 5, 6].map((line) => (
          <path
            key={line}
            d={`M-40 ${362 + line * 14} C 185 ${298 + line * 9}, 435 ${418 - line * 11}, 900 ${282 + line * 16}`}
            strokeWidth={line === 3 ? "0.95" : "0.55"}
          />
        ))}
      </g>

      {/* Corner registration hairlines (editorial / academic print aesthetic) */}
      <g stroke="currentColor" strokeWidth="0.7" opacity={dark ? "0.24" : "0.16"}>
        <path d="M28 52V28h24" fill="none" />
        <path d="M808 28h24v24" fill="none" />
        <path d="M28 490v24h24" fill="none" />
        <path d="M808 514h24v-24" fill="none" />
      </g>

      {/* Ultra-subtle tactile surface noise */}
      <rect
        width="860"
        height="542"
        filter={`url(#${prefix}-grain)`}
        opacity={dark ? "0.04" : "0.025"}
      />
    </svg>
  );
}

export function SimulationEmblem({
  compact = false,
  tone = "default",
}: {
  compact?: boolean;
  tone?: "default" | "gold" | "foil";
}) {
  const toneClass =
    tone === "gold"
      ? "voter-emblem--gold"
      : tone === "foil"
        ? "voter-emblem--foil"
        : "";
  return (
    <span
      className={`voter-emblem ${compact ? "voter-emblem--compact" : ""} ${toneClass}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 48 48" fill="none">
        {/* Clean octagonal academic civic mark — non-governmental, original */}
        <path
          d="M24 3.5 38.5 9.5 44.5 24 38.5 38.5 24 44.5 9.5 38.5 3.5 24 9.5 9.5Z"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <circle cx="24" cy="24" r="13.5" stroke="currentColor" strokeWidth="0.8" opacity="0.6" />
        <path
          d="M24 12.5 27.2 20.8 35.5 24 27.2 27.2 24 35.5 20.8 27.2 12.5 24 20.8 20.8Z"
          stroke="currentColor"
          strokeWidth="1.1"
          fill="currentColor"
          fillOpacity="0.14"
        />
        <circle cx="24" cy="24" r="2.6" fill="currentColor" />
      </svg>
    </span>
  );
}
