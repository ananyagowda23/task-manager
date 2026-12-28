import { useState, type CSSProperties } from 'react';
import type { StickerId } from '../data/homeData';

interface CuteStickerProps {
  kind: StickerId;
  angle?: number;
  label: string;
  onActivate?: () => void;
  className?: string;
}

export function CuteSticker({
  kind,
  angle = -8,
  label,
  onActivate,
  className = '',
}: CuteStickerProps) {
  const [wiggling, setWiggling] = useState(false);

  const handleClick = () => {
    setWiggling(false);
    window.requestAnimationFrame(() => setWiggling(true));
    onActivate?.();
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onAnimationEnd={() => setWiggling(false)}
      aria-label={label}
      title={label}
      className={`cute-sticker bg-transparent border-0 p-1 rounded-full leading-none ${
        wiggling ? 'cute-sticker--wiggle' : ''
      } ${className}`}
      style={{ '--sticker-angle': `${angle}deg` } as CSSProperties}
    >
      {kind === 'star' && (
        <svg width={24} height={24} viewBox="0 0 28 28" aria-hidden="true">
          <path
            d="M14 2.5l3.2 6.8 7.5 1-5.5 5.2 1.4 7.4L14 19.3 7.4 22.9l1.4-7.4-5.5-5.2 7.5-1L14 2.5z"
            fill="#F5D867"
            stroke="#141414"
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </svg>
      )}
      {kind === 'flower' && (
        <svg width={24} height={24} viewBox="0 0 28 28" aria-hidden="true">
          <circle cx={14} cy={8} r={4.5} fill="#F5B8DA" stroke="#141414" strokeWidth={1.8} />
          <circle cx={19.5} cy={12} r={4.5} fill="#F5B8DA" stroke="#141414" strokeWidth={1.8} />
          <circle cx={17.5} cy={18.5} r={4.5} fill="#F5B8DA" stroke="#141414" strokeWidth={1.8} />
          <circle cx={10.5} cy={18.5} r={4.5} fill="#F5B8DA" stroke="#141414" strokeWidth={1.8} />
          <circle cx={8.5} cy={12} r={4.5} fill="#F5B8DA" stroke="#141414" strokeWidth={1.8} />
          <circle cx={14} cy={14} r={3.6} fill="#F5D867" stroke="#141414" strokeWidth={1.8} />
        </svg>
      )}
      {kind === 'moon' && (
        <svg width={22} height={22} viewBox="0 0 28 28" aria-hidden="true">
          <path
            d="M19.5 17.8A8 8 0 0 1 10.2 6.5a8.5 8.5 0 1 0 9.3 11.3z"
            fill="#B6CBEA"
            stroke="#141414"
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </svg>
      )}
      {kind === 'heart' && (
        <svg width={22} height={22} viewBox="0 0 28 28" aria-hidden="true">
          <path
            d="M14 23s-8.5-5.2-8.5-11.2A4.8 4.8 0 0 1 14 8.7a4.8 4.8 0 0 1 8.5 3.1C22.5 17.8 14 23 14 23z"
            fill="#F5B8DA"
            stroke="#141414"
            strokeWidth={2}
            strokeLinejoin="round"
          />
        </svg>
      )}
    </button>
  );
}
