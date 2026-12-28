import type { VisionSticker } from '../../types/vision';

interface VisionStickerIconProps {
  sticker: VisionSticker;
  size?: number;
  color?: string;
}

export function VisionStickerIcon({
  sticker,
  size = 18,
  color = '#E07AB5',
}: VisionStickerIconProps) {
  if (sticker === 'none') return null;

  if (sticker === 'flower') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <circle cx={12} cy={7} r={3.2} fill={color} opacity={0.85} />
        <circle cx={17} cy={10.5} r={3.2} fill={color} opacity={0.85} />
        <circle cx={15} cy={16.5} r={3.2} fill={color} opacity={0.85} />
        <circle cx={9} cy={16.5} r={3.2} fill={color} opacity={0.85} />
        <circle cx={7} cy={10.5} r={3.2} fill={color} opacity={0.85} />
        <circle cx={12} cy={12} r={2.5} fill="#F5D867" />
      </svg>
    );
  }
  if (sticker === 'heart') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 20.5s-7.5-4.7-9.2-8.7C1.5 8.8 3.6 5.5 7 5.5c2 0 3.7 1.1 5 2.7 1.3-1.6 3-2.7 5-2.7 3.4 0 5.5 3.3 4.2 6.3-1.7 4-9.2 8.7-9.2 8.7z"
          fill={color}
          opacity={0.85}
        />
      </svg>
    );
  }
  if (sticker === 'moon') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M19.5 14.2A7.5 7.5 0 0 1 9.8 4.5a7.5 7.5 0 1 0 9.7 9.7z"
          fill="#F5D867"
          stroke="#B3892E"
          strokeWidth={1.2}
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  if (sticker === 'sparkle') {
    return (
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 2l2.1 7.2L21 12l-6.9 2.8L12 22l-2.1-7.2L3 12l6.9-2.8L12 2z"
          fill="#F5D867"
          stroke={color}
          strokeWidth={1.1}
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 3l2.7 5.5L21 9.4l-4.5 4.4 1.1 6.2L12 17l-5.6 3 1.1-6.2L3 9.4l6.3-.9L12 3z"
        fill="#F5D867"
        stroke="#B3892E"
        strokeWidth={1.1}
        strokeLinejoin="round"
      />
    </svg>
  );
}
