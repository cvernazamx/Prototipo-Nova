export function TechBackdrop() {
  return (
    <svg
      className="tech-backdrop"
      viewBox="0 0 1000 1000"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id="nova-core-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#7fe7c4" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#7fe7c4" stopOpacity="0" />
        </radialGradient>
        <pattern id="nova-dot-matrix" width="26" height="26" patternUnits="userSpaceOnUse">
          <circle cx="1.4" cy="1.4" r="1.1" fill="#7fe7c4" fillOpacity="0.13" />
        </pattern>
      </defs>

      <rect width="1000" height="1000" fill="url(#nova-dot-matrix)" />
      <circle cx="760" cy="640" r="290" fill="url(#nova-core-glow)" opacity="0.55" />

      <g className="tech-traces">
        <path d="M-20 190 H170 L220 240 H350" />
        <path d="M-20 315 H115 L165 265 H285 L325 305 H420" />
        <path d="M-20 735 H145 L195 685 H320" />
        <path d="M-20 850 H95 L145 800 H260" />
        <path d="M610 110 H760 L815 165 H1020" />
        <path d="M1020 470 H900 L855 515 H775" />
        <path d="M1020 585 H930 L885 630 H815" />
        <path d="M660 1020 V870 L710 820 V735" />
        <path d="M520 1020 V930 L560 890 V800" />
      </g>

      <g className="tech-streams">
        <path d="M-20 190 H170 L220 240 H350" />
        <path d="M1020 470 H900 L855 515 H775" />
        <path d="M660 1020 V870 L710 820 V735" />
      </g>

      <g className="tech-nodes">
        <circle cx="170" cy="190" r="3.2" />
        <circle cx="350" cy="240" r="4" className="is-pulse" />
        <circle cx="420" cy="305" r="3" />
        <circle cx="320" cy="685" r="4" className="is-pulse" />
        <circle cx="260" cy="800" r="3" />
        <circle cx="760" cy="110" r="3.2" />
        <circle cx="775" cy="515" r="4" className="is-pulse" />
        <circle cx="815" cy="630" r="3" />
        <circle cx="710" cy="820" r="3.2" />
        <circle cx="560" cy="890" r="3" />
      </g>

      <g className="tech-chip" transform="translate(642 534) rotate(-8)">
        <rect className="tech-chip-halo" x="-30" y="-30" width="260" height="260" rx="44" />
        <g className="tech-pins">
          <line x1="34" y1="-22" x2="34" y2="0" />
          <line x1="66" y1="-22" x2="66" y2="0" />
          <line x1="98" y1="-22" x2="98" y2="0" />
          <line x1="130" y1="-22" x2="130" y2="0" />
          <line x1="162" y1="-22" x2="162" y2="0" />
          <line x1="34" y1="200" x2="34" y2="222" />
          <line x1="66" y1="200" x2="66" y2="222" />
          <line x1="98" y1="200" x2="98" y2="222" />
          <line x1="130" y1="200" x2="130" y2="222" />
          <line x1="162" y1="200" x2="162" y2="222" />
          <line x1="-22" y1="34" x2="0" y2="34" />
          <line x1="-22" y1="66" x2="0" y2="66" />
          <line x1="-22" y1="98" x2="0" y2="98" />
          <line x1="-22" y1="130" x2="0" y2="130" />
          <line x1="-22" y1="162" x2="0" y2="162" />
          <line x1="200" y1="34" x2="222" y2="34" />
          <line x1="200" y1="66" x2="222" y2="66" />
          <line x1="200" y1="98" x2="222" y2="98" />
          <line x1="200" y1="130" x2="222" y2="130" />
          <line x1="200" y1="162" x2="222" y2="162" />
        </g>
        <rect className="tech-chip-body" x="0" y="0" width="200" height="200" rx="30" />
        <rect className="tech-chip-core" x="40" y="40" width="120" height="120" rx="20" />
        <text className="tech-chip-label" x="100" y="128" textAnchor="middle">
          N
        </text>
        <text className="tech-chip-sub" x="100" y="154" textAnchor="middle">
          NOVA CORE
        </text>
      </g>
    </svg>
  );
}
