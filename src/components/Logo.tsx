import { useId } from "react";

// TrueChart mark: a glossy green tile with three rising white bars and a
// "verified" check badge on the tallest one. Same art as src/app/icon.svg.
export function Logo({ size = 34, className = "" }: { size?: number; className?: string }) {
  // Unique gradient ids per instance: a shared id resolves to the first copy in
  // the DOM, and if that copy is hidden (display:none) the fill disappears.
  const uid = useId().replace(/:/g, "");
  const bg = `tc-logo-bg-${uid}`;
  const shine = `tc-logo-shine-${uid}`;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="TrueChart" className={className}>
      <defs>
        <linearGradient id={bg} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2fd47c" />
          <stop offset="0.55" stopColor="#00a651" />
          <stop offset="1" stopColor="#00602f" />
        </linearGradient>
        <linearGradient id={shine} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="0.5" y="0.5" width="63" height="63" rx="18" fill={`url(#${bg})`} />
      <path d="M18.5 1h27A17.5 17.5 0 0 1 63 18.5V26C46 34 18 34 1 26v-7.5A17.5 17.5 0 0 1 18.5 1z" fill={`url(#${shine})`} />
      <rect x="0.5" y="0.5" width="63" height="63" rx="18" fill="none" stroke="#fff" strokeOpacity="0.25" />
      <rect x="12" y="37" width="9" height="15" rx="3" fill="#fff" fillOpacity="0.55" />
      <rect x="25" y="29" width="9" height="23" rx="3" fill="#fff" fillOpacity="0.8" />
      <rect x="38" y="25" width="9" height="27" rx="3" fill="#fff" />
      <circle cx="44.5" cy="16.5" r="9.5" fill="#0d2e1c" stroke="#fff" strokeWidth="2.5" />
      <path d="m40.2 16.8 3 3 5.6-6.2" fill="none" stroke="#4fd88c" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// TrueChart wordmark: "True" in a firm weight, "Chart" thin, tight tracking.
// Colour comes from the parent (currentColor); `accent` tints "Chart".
export function Wordmark({ className = "text-xl", accent }: { className?: string; accent?: string }) {
  return (
    <span className={`leading-none tracking-[-0.04em] ${className}`}>
      <span className="font-semibold">True</span>
      <span className="font-extralight" style={accent ? { color: accent } : undefined}>Chart</span>
    </span>
  );
}
