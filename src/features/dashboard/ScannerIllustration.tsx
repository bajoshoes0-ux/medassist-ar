/**
 * Decorative scanner illustration for the dashboard hero card.
 * Inline SVG drawn with design-token colours (no external image):
 * a medicine box inside camera scan-frame corners with a scan line.
 * Purely decorative — the surrounding text carries the meaning, so the
 * SVG is hidden from assistive technology.
 */
export function ScannerIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 320 240"
      aria-hidden="true"
      focusable="false"
      className={className}
      role="presentation"
    >
      {/* Soft backdrop */}
      <rect x="8" y="8" width="304" height="224" rx="24" className="fill-surface-secondary" />
      <circle cx="262" cy="52" r="30" className="fill-accent" opacity="0.45" />
      <circle cx="52" cy="196" r="22" className="fill-accent" opacity="0.35" />

      {/* Medicine box */}
      <g>
        <rect
          x="112"
          y="62"
          width="96"
          height="122"
          rx="10"
          className="fill-surface stroke-border"
          strokeWidth="2"
        />
        <rect x="112" y="62" width="96" height="34" rx="10" className="fill-primary" />
        <rect x="112" y="86" width="96" height="10" className="fill-primary" />
        {/* Cross mark on the box header */}
        <path
          d="M154 70h12v7h7v12h-7v7h-12v-7h-7V77h7z"
          className="fill-surface"
          transform="translate(0 -4)"
        />
        {/* Label lines */}
        <rect
          x="128"
          y="112"
          width="64"
          height="8"
          rx="4"
          className="fill-text-primary"
          opacity="0.75"
        />
        <rect
          x="128"
          y="128"
          width="46"
          height="7"
          rx="3.5"
          className="fill-text-secondary"
          opacity="0.65"
        />
        <rect
          x="128"
          y="143"
          width="54"
          height="7"
          rx="3.5"
          className="fill-text-secondary"
          opacity="0.45"
        />
        {/* Barcode */}
        <g className="fill-text-primary" opacity="0.8">
          <rect x="128" y="160" width="3" height="14" />
          <rect x="134" y="160" width="2" height="14" />
          <rect x="139" y="160" width="4" height="14" />
          <rect x="146" y="160" width="2" height="14" />
          <rect x="151" y="160" width="3" height="14" />
          <rect x="157" y="160" width="5" height="14" />
          <rect x="165" y="160" width="2" height="14" />
          <rect x="170" y="160" width="4" height="14" />
          <rect x="177" y="160" width="2" height="14" />
          <rect x="182" y="160" width="3" height="14" />
        </g>
      </g>

      {/* Scan line */}
      <rect
        x="84"
        y="118"
        width="152"
        height="4"
        rx="2"
        className="fill-primary-dark"
        opacity="0.85"
      />
      <rect
        x="84"
        y="110"
        width="152"
        height="20"
        rx="10"
        className="fill-primary"
        opacity="0.14"
      />

      {/* Camera scan-frame corners */}
      <g
        fill="none"
        className="stroke-primary-dark"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M84 66V52a8 8 0 0 1 8-8h14" />
        <path d="M214 44h14a8 8 0 0 1 8 8v14" />
        <path d="M236 180v14a8 8 0 0 1-8 8h-14" />
        <path d="M106 202H92a8 8 0 0 1-8-8v-14" />
      </g>
    </svg>
  );
}
