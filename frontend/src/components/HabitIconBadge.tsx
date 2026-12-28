import type { HabitCategory, HabitIcon } from '../types/routines';

export interface CategoryPalette {
  bg: string;
  doneBg: string;
  border: string;
  iconBg: string;
  accent: string;
  checkBg: string;
}

export const CATEGORY_PALETTES: Record<HabitCategory, CategoryPalette> = {
  Health: {
    bg: '#FFFDF5',
    doneBg: '#F9F0D8',
    border: '#EAD5A2',
    iconBg: '#FDF1CC',
    accent: '#9A6D14',
    checkBg: '#E6B84C',
  },
  Skincare: {
    bg: '#FFF9FC',
    doneBg: '#FCE8F2',
    border: '#EDC3D8',
    iconBg: '#FCE4F0',
    accent: '#9E3970',
    checkBg: '#DF7AA9',
  },
  Study: {
    bg: '#F8FBFF',
    doneBg: '#E6EFFB',
    border: '#BDD3EE',
    iconBg: '#E3EFFC',
    accent: '#2D5F99',
    checkBg: '#6B9ED6',
  },
  Mindfulness: {
    bg: '#FAFCF6',
    doneBg: '#EBF2DF',
    border: '#C5D8A6',
    iconBg: '#E9F2DA',
    accent: '#4B6B27',
    checkBg: '#8AA350',
  },
  'Self-care': {
    bg: '#FFFBF7',
    doneBg: '#FBECE2',
    border: '#EBC8B3',
    iconBg: '#FCE9DD',
    accent: '#9A512E',
    checkBg: '#D98E67',
  },
  Other: {
    bg: '#FBF9FF',
    doneBg: '#EEE8FA',
    border: '#D2C5EB',
    iconBg: '#EDE7FA',
    accent: '#5B4490',
    checkBg: '#947CC9',
  },
};

export function HabitIconSvg({
  icon,
  size = 16,
  color = 'currentColor',
}: {
  icon: HabitIcon;
  size?: number;
  color?: string;
}) {
  const strokeProps = {
    fill: 'none',
    stroke: color,
    strokeWidth: 1.85,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (icon) {
    case 'pill':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <rect x={4} y={9} width={16} height={6} rx={3} transform="rotate(-40 12 12)" {...strokeProps} />
          <line x1={9.6} y1={10.2} x2={14.4} y2={13.8} {...strokeProps} />
        </svg>
      );
    case 'sparkles':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3l1.9 5.3L19.2 10l-5.3 1.9L12 17.2l-1.9-5.3L4.8 10l5.3-1.7L12 3z" {...strokeProps} />
          <path d="M19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8L19 16z" fill={color} />
        </svg>
      );
    case 'droplet':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 3.2C12 3.2 5.5 10.6 5.5 14.8a6.5 6.5 0 0 0 13 0C18.5 10.6 12 3.2 12 3.2z" {...strokeProps} />
          <path d="M9.5 14.6a2.8 2.8 0 0 0 2.5 2.5" stroke={color} strokeWidth={1.6} strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'book':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 5.5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4z" {...strokeProps} />
          <path d="M20 5.5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z" {...strokeProps} />
        </svg>
      );
    case 'pencil':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4L16.5 3.5z" {...strokeProps} />
          <line x1={14.5} y1={5.5} x2={18.5} y2={9.5} {...strokeProps} />
        </svg>
      );
    case 'moon':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 14.6A8.5 8.5 0 1 1 9.4 4a6.7 6.7 0 0 0 10.6 10.6z" {...strokeProps} />
        </svg>
      );
    case 'sun':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx={12} cy={12} r={4.2} {...strokeProps} />
          <line x1={12} y1={2.8} x2={12} y2={5.2} {...strokeProps} />
          <line x1={12} y1={18.8} x2={12} y2={21.2} {...strokeProps} />
          <line x1={2.8} y1={12} x2={5.2} y2={12} {...strokeProps} />
          <line x1={18.8} y1={12} x2={21.2} y2={12} {...strokeProps} />
          <line x1={5.5} y1={5.5} x2={7.2} y2={7.2} {...strokeProps} />
          <line x1={16.8} y1={16.8} x2={18.5} y2={18.5} {...strokeProps} />
          <line x1={18.5} y1={5.5} x2={16.8} y2={7.2} {...strokeProps} />
          <line x1={7.2} y1={16.8} x2={5.5} y2={18.5} {...strokeProps} />
        </svg>
      );
    case 'star':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 3.2l2.6 5.4 6 .8-4.3 4.2 1 5.9L12 16.7 6.7 19.5l1-5.9-4.3-4.2 6-.8L12 3.2z"
            {...strokeProps}
          />
        </svg>
      );
    case 'leaf':
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 19c0-7.5 5-13.5 14-14-0.5 9-6.5 14-14 14z" {...strokeProps} />
          <path d="M5 19l7.5-7.5" {...strokeProps} />
        </svg>
      );
    case 'heart':
    default:
      return (
        <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 20s-7-4.5-8.6-8.7C2 7.5 4.4 4.5 7.6 4.5c2 0 3.5 1.1 4.4 2.6.9-1.5 2.4-2.6 4.4-2.6 3.2 0 5.6 3 4.2 6.8C19 15.5 12 20 12 20z"
            {...strokeProps}
          />
        </svg>
      );
  }
}

export function HabitIconBadge({
  icon,
  category,
  done = false,
}: {
  icon: HabitIcon;
  category: HabitCategory;
  done?: boolean;
}) {
  const palette = CATEGORY_PALETTES[category];
  return (
    <span
      aria-hidden="true"
      className="w-[28px] h-[28px] rounded-[9px] shrink-0 flex items-center justify-center transition-colors"
      style={{
        backgroundColor: done ? 'rgba(255,255,255,0.72)' : palette.iconBg,
        color: palette.accent,
      }}
    >
      <HabitIconSvg icon={icon} size={15} color={palette.accent} />
    </span>
  );
}
