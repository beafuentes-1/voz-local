export function BrandMark({
  className = "h-10 w-10",
  variant = "color",
}: {
  className?: string;
  variant?: "color" | "light";
}) {
  const bg = variant === "light" ? "rgba(255,255,255,0.14)" : "#122347";
  const border = variant === "light" ? "rgba(255,255,255,0.24)" : "#1D3B7A";
  const mountainBase = variant === "light" ? "rgba(250,246,238,0.28)" : "#1D3B7A";

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="16"
        fill={bg}
        stroke={border}
        strokeWidth="1.5"
      />
      {/* Acoustic arcs echoing across the volcanic valley */}
      <path
        d="M15 24C19.8 17 25.5 13.5 32 13.5C38.5 13.5 44.2 17 49 24"
        stroke="#14B8A6"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.65"
      />
      <path
        d="M21 25.5C24.2 20.8 27.9 18.8 32 18.8C36.1 18.8 39.8 20.8 43 25.5"
        stroke="#D95338"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      {/* Centered voice waveform bars */}
      <rect x="26" y="26" width="3" height="10" rx="1.5" fill="#14B8A6" />
      <rect x="30.5" y="22.5" width="3" height="15" rx="1.5" fill="#FAF6EE" />
      <rect x="35" y="26" width="3" height="10" rx="1.5" fill="#14B8A6" />
      {/* Twin volcanic silhouette (Ilamatepec & Izalco) */}
      <path d="M10 49L25 32L32 40L40 29L54 49H10Z" fill={mountainBase} />
      <path d="M10 49L25 32L31 49H10Z" fill="#14B8A6" fillOpacity="0.32" />
      <path d="M33 49L40 29L54 49H33Z" fill="#D95338" fillOpacity="0.28" />
      {/* Pacific horizon bar */}
      <rect x="10" y="49" width="44" height="2.4" rx="1.2" fill="#14B8A6" />
    </svg>
  );
}

export function TopographicBackdrop({
  className = "",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 1200 320"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <path
        d="M-40 230C120 180 210 265 360 210C510 155 590 70 760 125C930 180 1040 110 1240 165"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M-40 260C140 210 235 290 385 235C535 180 615 95 785 150C955 205 1065 135 1240 190"
        stroke="currentColor"
        strokeWidth="1.1"
      />
      <path
        d="M-40 200C105 150 185 235 335 180C485 125 565 40 735 95C905 150 1015 80 1240 135"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        d="M-40 290C160 245 265 315 415 260C565 205 645 120 815 175C985 230 1090 165 1240 220"
        stroke="currentColor"
        strokeWidth="0.9"
      />
      {/* Contour rings around volcanic peak */}
      <ellipse
        cx="720"
        cy="125"
        rx="118"
        ry="42"
        transform="rotate(-8 720 125)"
        stroke="currentColor"
        strokeWidth="1"
      />
      <ellipse
        cx="720"
        cy="125"
        rx="74"
        ry="24"
        transform="rotate(-8 720 125)"
        stroke="currentColor"
        strokeWidth="1"
      />
      <ellipse
        cx="720"
        cy="125"
        rx="32"
        ry="10"
        transform="rotate(-8 720 125)"
        stroke="currentColor"
        strokeWidth="1"
      />
      <ellipse
        cx="275"
        cy="215"
        rx="92"
        ry="30"
        transform="rotate(6 275 215)"
        stroke="currentColor"
        strokeWidth="0.9"
      />
    </svg>
  );
}

export function AnilWovenDivider({
  className = "h-1.5 w-full",
}: {
  className?: string;
}) {
  return (
    <div
      className={className}
      aria-hidden="true"
      style={{
        backgroundImage:
          "repeating-linear-gradient(90deg, #122347 0px, #122347 36px, #1D3B7A 36px, #1D3B7A 64px, #0D9488 64px, #0D9488 88px, #B8732A 88px, #B8732A 104px, #D95338 104px, #D95338 124px, #FAF6EE 124px, #FAF6EE 128px)",
      }}
    />
  );
}
