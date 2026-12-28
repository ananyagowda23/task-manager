import type { TrackId } from '../../types/study';

interface TrackIconProps {
  trackId: TrackId;
  color: string;
  size?: number;
}

/** Crisp custom pastel SVG illustrations representing each learning track. */
export function TrackIcon({ trackId, color, size = 22 }: TrackIconProps) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  switch (trackId) {
    case 'foundations':
      return (
        <svg {...common}>
          <polyline points="8 7 3 12 8 17" />
          <polyline points="16 7 21 12 16 17" />
          <line x1={13.5} y1={5} x2={10.5} y2={19} />
        </svg>
      );
    case 'dsa':
      return (
        <svg {...common}>
          <circle cx={12} cy={5} r={2.4} />
          <circle cx={6} cy={13} r={2.4} />
          <circle cx={18} cy={13} r={2.4} />
          <circle cx={12} cy={19} r={2.2} />
          <path d="M10.4 6.8L7.6 11.1M13.6 6.8l2.8 4.3M7.8 14.8l2.6 2.8M16.2 14.8l-2.6 2.8" />
        </svg>
      );
    case 'databases':
      return (
        <svg {...common}>
          <ellipse cx={12} cy={6} rx={7.5} ry={3} />
          <path d="M4.5 6v6c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3V6" />
          <path d="M4.5 12v6c0 1.66 3.36 3 7.5 3s7.5-1.34 7.5-3v-6" />
        </svg>
      );
    case 'core-cs':
      return (
        <svg {...common}>
          <rect x={6} y={6} width={12} height={12} rx={2.5} />
          <rect x={9.5} y={9.5} width={5} height={5} rx={1} />
          <path d="M9 3v3M15 3v3M9 18v3M15 18v3M3 9h3M3 15h3M18 9h3M18 15h3" />
        </svg>
      );
    case 'system-design':
      return (
        <svg {...common}>
          <rect x={3} y={4} width={6.5} height={5.5} rx={1.5} />
          <rect x={14.5} y={4} width={6.5} height={5.5} rx={1.5} />
          <rect x={8.75} y={14.5} width={6.5} height={5.5} rx={1.5} />
          <path d="M6.25 9.5V12h11.5V9.5M12 12v2.5" />
        </svg>
      );
    case 'cloud-devops':
      return (
        <svg {...common}>
          <path d="M6.5 18h11a4 4 0 0 0 .8-7.92A5.5 5.5 0 0 0 7.7 8.4 3.8 3.8 0 0 0 6.5 18Z" />
          <path d="M9.5 13.5l2 2 3.5-3.5" />
        </svg>
      );
    case 'ai-engineering':
      return (
        <svg {...common}>
          <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" />
          <path d="M18.5 16l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
        </svg>
      );
  }
}
