export function OraIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={`inline-block shrink-0 drop-shadow-[0_0_6px_rgba(34,211,238,0.55)] ${className}`}
    >
      <defs>
        <linearGradient id="ora-coin-fill" x1="4" y1="4" x2="20" y2="20" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="50%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id="ora-orbit-stroke" x1="2" y1="16" x2="22" y2="8" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="50%" stopColor="#a5f3fc" />
          <stop offset="100%" stopColor="#fde047" />
        </linearGradient>
      </defs>
      {/* Orbital cyan-gold ring */}
      <ellipse
        cx="12"
        cy="12"
        rx="10.2"
        ry="4.2"
        transform="rotate(-24 12 12)"
        stroke="url(#ora-orbit-stroke)"
        strokeWidth="1.9"
      />
      {/* Golden coin core */}
      <circle cx="12" cy="12" r="5.9" fill="url(#ora-coin-fill)" stroke="#fef9c3" strokeWidth="1.1" />
      {/* Inner star-core sparkle */}
      <circle cx="12" cy="12" r="2.2" fill="#0f172a" opacity="0.22" />
      <circle cx="10.2" cy="10.2" r="1.2" fill="#ffffff" opacity="0.8" />
      {/* Orbiting cyan energy node */}
      <circle cx="20.6" cy="8.2" r="1.6" fill="#67e8f9" />
    </svg>
  );
}
