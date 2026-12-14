export function SheruPortrait({ className = 'w-28 h-28' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 160 160"
      className={className}
      role="img"
      aria-label="Sheru Bhai character portrait"
    >
      <defs>
        <linearGradient id="bgGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e293b" />
          <stop offset="100%" stopColor="#0f172a" />
        </linearGradient>
        <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
      </defs>

      <rect width="160" height="160" rx="16" fill="url(#bgGrad)" />
      <circle cx="80" cy="76" r="56" fill="#f59e0b" opacity="0.14" />

      {/* Shoulders / Charcoal Jacket */}
      <path
        d="M20 158 C24 122 50 112 80 112 C110 112 136 122 140 158 Z"
        fill="#0f172a"
        stroke="#334155"
        strokeWidth="2"
      />
      {/* Jacket Lapels */}
      <path d="M56 114 L74 146 L52 146 Z" fill="#1e293b" />
      <path d="M104 114 L86 146 L108 146 Z" fill="#1e293b" />

      {/* Inner Shirt & Gold Chain */}
      <path d="M62 112 L80 144 L98 112 Z" fill="#334155" />
      <path
        d="M64 118 Q80 136 96 118"
        fill="none"
        stroke="url(#goldGrad)"
        strokeWidth="4"
        strokeLinecap="round"
      />

      {/* Neck */}
      <rect x="68" y="94" width="24" height="24" rx="8" fill="#c98553" />

      {/* Head */}
      <rect x="52" y="42" width="56" height="64" rx="26" fill="#d99b66" />

      {/* Stylish Hair */}
      <path
        d="M50 62 C48 36 66 26 84 28 C102 30 114 42 110 62 C106 48 92 44 76 46 C62 48 54 54 50 62 Z"
        fill="#0f172a"
      />

      {/* Stubble / Beard & Mustache */}
      <path
        d="M54 80 C56 100 68 108 80 108 C92 108 104 100 106 80 C102 90 92 96 80 96 C68 96 58 90 54 80 Z"
        fill="#1e293b"
        opacity="0.82"
      />
      <path d="M67 84 Q80 79 93 84" stroke="#0f172a" strokeWidth="3.5" fill="none" strokeLinecap="round" />

      {/* Confident Smirk */}
      <path d="M72 90 Q82 94 90 88" stroke="#fef3c7" strokeWidth="2.5" fill="none" strokeLinecap="round" />

      {/* Aviator Sunglasses */}
      <g>
        <path
          d="M54 62 L76 62 L74 75 C72 78 58 78 55 72 Z"
          fill="#020617"
          stroke="url(#goldGrad)"
          strokeWidth="2.2"
        />
        <path
          d="M84 62 L106 62 L105 72 C102 78 88 78 86 75 Z"
          fill="#020617"
          stroke="url(#goldGrad)"
          strokeWidth="2.2"
        />
        <line x1="76" y1="64" x2="84" y2="64" stroke="url(#goldGrad)" strokeWidth="2.2" />
        {/* Lens glint */}
        <line x1="59" y1="65" x2="65" y2="73" stroke="#38bdf8" strokeWidth="1.5" opacity="0.55" />
        <line x1="89" y1="65" x2="95" y2="73" stroke="#38bdf8" strokeWidth="1.5" opacity="0.55" />
      </g>
    </svg>
  );
}
