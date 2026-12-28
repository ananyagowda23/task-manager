interface BracketPanelProps {
  children: React.ReactNode;
  className?: string;
  cornerColor?: string;
}

/** Signature 4-corner bracket frame inspired by the editorial layout. */
export function BracketPanel({
  children,
  className = '',
  cornerColor = 'currentColor',
}: BracketPanelProps) {
  const corners = [
    'top-0 right-0',
    'top-0 left-0 -scale-x-100',
    'bottom-0 left-0 -scale-100',
    'bottom-0 right-0 -scale-y-100',
  ];

  return (
    <div className={`relative px-4 py-4 sm:px-5 sm:py-5 ${className}`}>
      {corners.map((pos, i) => (
        <svg
          key={i}
          width={11}
          height={11}
          viewBox="0 0 10.5 10.5"
          fill="none"
          aria-hidden="true"
          className={`pointer-events-none absolute ${pos}`}
          style={{ color: cornerColor }}
        >
          <path d="M0 0.5H10V10.5" stroke="currentColor" strokeWidth={1.3} />
        </svg>
      ))}
      {children}
    </div>
  );
}

interface ChamferButtonProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  type?: 'button' | 'submit';
  accentColor?: string;
  bgColor?: string;
  textColor?: string;
}

/** Signature chamfered CTA button with left-to-right pastel flood hover. */
export function ChamferButton({
  children,
  onClick,
  className = '',
  type = 'button',
  accentColor = '#abbdce',
  bgColor = '#4c0220',
  textColor = '#f9d8e1',
  hoverTextColor = '#4c0220',
}: ChamferButtonProps & { hoverTextColor?: string }) {
  return (
    <button
      type={type}
      onClick={onClick}
      className={`group relative inline-flex items-center justify-center gap-3 h-[48px] px-7 border-0 bg-transparent cursor-pointer overflow-hidden font-space text-[14px] font-bold uppercase tracking-[0.12em] ${className}`}
      style={{ color: textColor }}
    >
      <svg
        viewBox="0 0 220 50"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full"
      >
        <path d="M220 42L212.932 50H0V0H220V42Z" fill={bgColor} />
        <path
          d="M220 42L212.932 50H0V0H220V42Z"
          fill={accentColor}
          className="origin-left scale-x-0 group-hover:scale-x-100 transition-transform duration-300 ease-out"
        />
        <path
          d="M220 42L212.932 50H0V0H220V42Z"
          fill="none"
          stroke={accentColor}
          strokeOpacity={0.4}
          strokeWidth={1.4}
        />
        <path
          d="M205 49.5H213L219.5 42V36M212 0.5H219.5V7M8 0.5H0.5V7M7.5 49.5H0.5V42.5"
          fill="none"
          stroke={accentColor}
          strokeWidth={1.4}
        />
      </svg>
      <span
        className="relative z-10 inline-flex items-center gap-3 transition-colors duration-200 group-hover:text-[var(--vb-hover-ink)]"
        style={{ '--vb-hover-ink': hoverTextColor } as React.CSSProperties}
      >
        <span>{children}</span>
        <svg
          width={13}
          height={10}
          viewBox="0 0 13.7071 10.7071"
          fill="none"
          aria-hidden="true"
          className="transition-transform duration-200 group-hover:translate-x-1"
        >
          <path
            d="M0 5.35355H13M8 10.3536L13 5.35355L8 0.353553"
            stroke="currentColor"
            strokeWidth={1.5}
          />
        </svg>
      </span>
    </button>
  );
}
