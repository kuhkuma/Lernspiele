/** Dekorative Landschaft für Eingangs- und Startbildschirm (rein schmückend). */
export function Scenery({ height = 180 }: { height?: number }) {
  return (
    <svg viewBox="0 0 1200 220" width="100%" height={height} preserveAspectRatio="xMidYMax slice" aria-hidden="true" style={{ display: "block" }}>
      <g stroke="#2b3a3a" strokeWidth="2" strokeLinejoin="round">
        <path d="M0 150 C150 90 260 120 380 100 S620 60 760 110 1000 70 1200 120V220H0z" fill="#a9d58f" />
        <path d="M0 175 C200 140 360 170 520 150 S860 130 1000 160 1150 150 1200 160V220H0z" fill="#6aa84f" />
        <path d="M820 112 880 40l40 50 26-30 54 60z" fill="#dfe5e4" />
        <path d="m880 40-14 18 8-3 6 6 8-5z" fill="#fff" />
        <path d="M120 120V82l18-14 18 14v38" fill="#fbd77a" />
        <path d="M114 84l24-22 24 22z" fill="#e8664a" />
        <rect x="132" y="96" width="12" height="24" rx="5" fill="#9a6a43" />
        <path d="M0 196h1200" stroke="#7a5638" strokeWidth="4" fill="none" />
        <path d="M0 202h1200" stroke="#7a5638" strokeWidth="2" strokeDasharray="10 14" fill="none" />
        <g transform="translate(560 158)">
          <rect x="0" y="6" width="70" height="26" rx="5" fill="#e8664a" />
          <rect x="8" y="11" width="16" height="11" rx="3" fill="#cfe9f6" />
          <rect x="30" y="11" width="16" height="11" rx="3" fill="#cfe9f6" />
          <path d="M70 14h24a8 8 0 0 1 8 8v10H70z" fill="#1f5e5b" />
          <rect x="80" y="0" width="10" height="14" fill="#a9b4b3" />
          <circle cx="14" cy="36" r="6" fill="#f2b134" />
          <circle cx="50" cy="36" r="6" fill="#f2b134" />
          <circle cx="88" cy="36" r="6" fill="#f2b134" />
          <rect x="-74" y="10" width="64" height="22" rx="5" fill="#f2b134" />
          <rect x="-66" y="14" width="14" height="10" rx="3" fill="#cfe9f6" />
          <rect x="-44" y="14" width="14" height="10" rx="3" fill="#cfe9f6" />
          <circle cx="-62" cy="36" r="6" fill="#1f5e5b" />
          <circle cx="-22" cy="36" r="6" fill="#1f5e5b" />
        </g>
        <circle cx="1060" cy="50" r="26" fill="#f2b134" />
        <path d="M300 50q10-14 24 0 14-6 18 6-10 8-42 0z" fill="#fff" />
        <path d="M640 34q10-14 24 0 14-6 18 6-10 8-42 0z" fill="#fff" />
        {[[260, 150], [420, 140], [980, 150], [1110, 158]].map(([x, y]) => (
          <g key={x}>
            <path d={`M${x} ${y}v14`} />
            <circle cx={x} cy={(y as number) - 8} r="12" fill="#3f7a2b" />
          </g>
        ))}
      </g>
    </svg>
  );
}
