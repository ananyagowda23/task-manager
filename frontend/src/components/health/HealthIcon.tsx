import type { HealthIconId } from '../../types/health';

export function HealthIcon({
  id,
  size = 16,
  color = 'currentColor',
}: {
  id: HealthIconId;
  size?: number;
  color?: string;
}) {
  const s = {
    fill: 'none',
    stroke: color,
    strokeWidth: 1.85,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  let graphic: React.ReactNode;
  switch (id) {
    case 'cleanser':
      graphic = (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x={8} y={8} width={8} height={12} rx={3} {...s} />
          <path d="M10 8V5h4v3M12 5V3M14 3h2.5" {...s} />
          <circle cx={19} cy={7} r={1.2} fill={color} opacity={0.55} />
        </svg>
      );
      break;
    case 'toner':
      graphic = (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 5h6l1 4v9a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3V9z" {...s} />
          <line x1={8.5} y1={13} x2={15.5} y2={13} {...s} />
        </svg>
      );
      break;
    case 'serum':
      graphic = (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10 3h4v4l-1.5 2v7a2.5 2.5 0 0 1-1 0V9L10 7z" {...s} />
          <path d="M12 19c1.2 0 2 1 2 2s-.8 1.5-2 1.5-2-.5-2-1.5.8-2 2-2z" fill={color} opacity={0.45} />
        </svg>
      );
      break;
    case 'cream':
      graphic = (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x={5} y={10} width={14} height={9} rx={3} {...s} />
          <path d="M6.5 10V8.5A2.5 2.5 0 0 1 9 6h6a2.5 2.5 0 0 1 2.5 2.5V10" {...s} />
        </svg>
      );
      break;
    case 'sun':
      graphic = (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx={12} cy={12} r={4} {...s} />
          <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4" {...s} />
        </svg>
      );
      break;
    case 'lip':
      graphic = (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 12c2.5-3 5-3 8-1 3-2 5.5-2 8 1-2.5 4-5.5 5-8 5s-5.5-1-8-5z" {...s} />
          <path d="M4.5 12h15" {...s} />
        </svg>
      );
      break;
    case 'makeup':
      graphic = (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx={12} cy={12} r={7} {...s} />
          <path d="M8.5 12c1-1.5 2.5-1.5 3.5 0s2.5 1.5 3.5 0" {...s} />
        </svg>
      );
      break;
    case 'sparkle':
      graphic = (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3l1.9 5.3L19.2 10l-5.3 1.9L12 17.2l-1.9-5.3L4.8 10l5.3-1.7L12 3z" {...s} />
          <circle cx={19} cy={18} r={1.6} fill={color} />
        </svg>
      );
      break;
    case 'brush':
      graphic = (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 16l12-12" {...s} />
          <path d="M14 6l4 4" {...s} />
          <path d="M16 4l4 4" {...s} />
          <path d="M3.5 16.5L7.5 20.5" {...s} />
        </svg>
      );
      break;
    case 'shower':
      graphic = (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 12a6 6 0 0 1 12 0z" {...s} />
          <path d="M12 6V3h5" {...s} />
          <path d="M8 16v1M12 16v2.5M16 16v1M10 19v1M14 19v1" {...s} />
        </svg>
      );
      break;
    case 'clothes':
      graphic = (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8 5l4 2 4-2 4 3-2 4-2-1v9H8v-9l-2 1-2-4z" {...s} />
        </svg>
      );
      break;
    case 'drop':
      graphic = (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3.5C12 3.5 6 10.5 6 14.5a6 6 0 0 0 12 0C18 10.5 12 3.5 12 3.5z" {...s} />
        </svg>
      );
      break;
    case 'home':
      graphic = (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 11l8-7 8 7" {...s} />
          <path d="M6 10v9h12v-9" {...s} />
        </svg>
      );
      break;
    case 'leaf':
      graphic = (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 19c0-7.5 5-13.5 14-14-.5 9-6.5 14-14 14z" {...s} />
          <path d="M5 19l7.5-7.5" {...s} />
        </svg>
      );
      break;
    case 'moon':
      graphic = (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M19.5 14.5A8 8 0 1 1 9.5 4.5a6.4 6.4 0 0 0 10 10z" {...s} />
        </svg>
      );
      break;
    case 'heart':
    default:
      graphic = (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 20s-7-4.5-8.5-8.7C2 7.5 4.4 4.5 7.6 4.5c2 0 3.5 1.1 4.4 2.6.9-1.5 2.4-2.6 4.4-2.6 3.2 0 5.6 3 4.1 6.8C19 15.5 12 20 12 20z" {...s} />
        </svg>
      );
      break;
  }

  return (
    <span className={`health-icon-wrap health-icon--${id} inline-flex items-center justify-center`}>
      {graphic}
    </span>
  );
}
