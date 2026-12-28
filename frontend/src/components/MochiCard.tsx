import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { AccessoryId } from '../data/homeData';
import { CuteSticker } from './CuteSticker';

interface MochiCardProps {
  completedCount: number;
  coins: number;
  happiness: number;
  affection: number;
  sleeping: boolean;
  equippedAccessory: AccessoryId | null;
  bounceKey: number;
  onToggleSleep: () => void;
  onPet: () => void;
  onOpenShop: () => void;
  onStickerClick: (message: string) => void;
}

export function MochiCard({
  completedCount,
  coins,
  happiness,
  affection,
  sleeping,
  equippedAccessory,
  bounceKey,
  onToggleSleep,
  onPet,
  onOpenShop,
  onStickerClick,
}: MochiCardProps) {
  const [hearts, setHearts] = useState<number[]>([]);
  const happy = !sleeping && completedCount >= 4;

  const mood = sleeping
    ? 'Shh… Mochi is dreaming.'
    : completedCount === 8
      ? 'Purring. A perfect day!'
      : happy
        ? 'So happy with you!'
        : 'Tick 4 things to make me smile.';

  const handlePet = () => {
    const id = Date.now() + Math.random();
    setHearts((prev) => [...prev.slice(-2), id]);
    onPet();
    window.setTimeout(() => {
      setHearts((prev) => prev.filter((item) => item !== id));
    }, 900);
  };

  return (
    <motion.section
      className="room-mochi-card room-card"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex items-center justify-between gap-2 mb-1">
        <CuteSticker
          kind="star"
          angle={-10}
          label="Tap star sticker"
          onActivate={() => onStickerClick('Sparkle saved for you!')}
        />
        <h2 className="font-script m-0 font-normal text-[28px] leading-[1.48] pb-0.5 text-[#141414]">
          Mochi
        </h2>
        <button
          type="button"
          onClick={onToggleSleep}
          aria-pressed={sleeping}
          aria-label={sleeping ? 'Wake Mochi up' : 'Put Mochi to sleep'}
          title={sleeping ? 'Wake Mochi' : 'Bedtime mode'}
          className="bg-[#fff]/70 hover:bg-[#fff] border border-[#141414]/20 rounded-full w-8 h-8 flex items-center justify-center transition-colors"
        >
          <svg width={15} height={15} viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M17.5 15.5A7 7 0 0 1 8.5 6.5a7.5 7.5 0 1 0 9 9z"
              fill={sleeping ? '#F5D867' : '#B6CBEA'}
              stroke="#141414"
              strokeWidth={1.8}
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <motion.div
        key={bounceKey}
        animate={bounceKey > 0 ? { y: [0, -10, 0], scale: [1, 1.05, 1] } : undefined}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="relative"
      >
        {/* Floating pet hearts */}
        <AnimatePresence>
          {hearts.map((id, idx) => (
            <motion.svg
              key={id}
              width={18}
              height={18}
              viewBox="0 0 24 24"
              aria-hidden="true"
              initial={{ opacity: 0, y: 6, x: (idx - 1) * 18, scale: 0.5 }}
              animate={{ opacity: [0, 1, 0], y: -26, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
              className="pointer-events-none absolute top-2 left-1/2 -ml-2 z-10"
            >
              <path
                d="M12 20s-7-4.3-7-9.2A4 4 0 0 1 12 8a4 4 0 0 1 7 2.8C19 15.7 12 20 12 20z"
                fill="#fff"
                stroke="#8a2b63"
                strokeWidth={1.8}
                strokeLinejoin="round"
              />
            </motion.svg>
          ))}
        </AnimatePresence>

        {/* Sleeping Zzz letters */}
        {sleeping && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1 right-6 font-pixel text-[#141414] text-[16px]"
          >
            <span className="mochi-zzz inline-block">z</span>
            <span className="mochi-zzz mochi-zzz--delay inline-block ml-1 text-[13px]">
              Z
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={handlePet}
          aria-label="Pet Mochi"
          title="Pet Mochi"
          className="bg-transparent border-0 p-0 mx-auto block w-full max-w-[220px] rounded-[20px] transition-transform active:scale-95"
        >
          <svg
            viewBox="0 0 200 170"
            role="img"
            aria-label="Mochi the cat"
            className={`w-full max-w-[220px] mx-auto block ${
              sleeping ? 'mochi-float--sleep' : 'mochi-float'
            }`}
          >
            {/* Original ears with subtle periodic twitch */}
            <path
              className="mochi-ears"
              d="M45 75 L48 22 L85 52 Z M155 75 L152 22 L115 52 Z"
              fill="#fff"
              stroke="#141414"
              strokeWidth={3}
              strokeLinejoin="round"
            />
            {/* Original head ellipse */}
            <ellipse
              cx={100}
              cy={105}
              rx={70}
              ry={58}
              fill="#fff"
              stroke="#141414"
              strokeWidth={3}
            />
            {/* Original blush cheeks */}
            <circle cx={62} cy={118} r={10} fill="#F5B8DA" />
            <circle cx={138} cy={118} r={10} fill="#F5B8DA" />

            {/* Equipped accessories */}
            {equippedAccessory === 'bow' && (
              <g transform="translate(128 42) rotate(18)">
                <path
                  d="M0 0 L-12 -8 L-10 8 Z M0 0 L12 -8 L10 8 Z"
                  fill="#e07ab5"
                  stroke="#141414"
                  strokeWidth={2.2}
                  strokeLinejoin="round"
                />
                <circle cx={0} cy={0} r={3.5} fill="#F5D867" stroke="#141414" strokeWidth={2} />
              </g>
            )}
            {equippedAccessory === 'crown' && (
              <path
                d="M78 49 L82 28 L94 40 L100 22 L106 40 L118 28 L122 49 Z"
                fill="#F5D867"
                stroke="#141414"
                strokeWidth={2.5}
                strokeLinejoin="round"
              />
            )}
            {equippedAccessory === 'scarf' && (
              <g>
                <path
                  d="M52 146 Q100 162 148 146 L144 158 Q100 172 56 158 Z"
                  fill="#F5D867"
                  stroke="#141414"
                  strokeWidth={2.4}
                  strokeLinejoin="round"
                />
                <path
                  d="M118 153 L128 168 L112 168 Z"
                  fill="#F5D867"
                  stroke="#141414"
                  strokeWidth={2.2}
                  strokeLinejoin="round"
                />
              </g>
            )}

            {/* Eyes: sleeping, happy, or calm (blinking) */}
            {sleeping ? (
              <path
                d="M68 101 q9 10 18 0 M114 101 q9 10 18 0"
                fill="none"
                stroke="#141414"
                strokeWidth={3.5}
                strokeLinecap="round"
              />
            ) : happy ? (
              <path
                d="M68 103 q9 -14 18 0 M114 103 q9 -14 18 0"
                fill="none"
                stroke="#141414"
                strokeWidth={4}
                strokeLinecap="round"
              />
            ) : (
              <g className="mochi-eye-blink">
                <circle cx={77} cy={100} r={6} fill="#141414" />
                <circle cx={123} cy={100} r={6} fill="#141414" />
              </g>
            )}

            {equippedAccessory === 'glasses' && (
              <g fill="none" stroke="#141414" strokeWidth={2.6} strokeLinecap="round">
                <circle cx={77} cy={100} r={14} fill="rgba(182,203,234,0.22)" />
                <circle cx={123} cy={100} r={14} fill="rgba(182,203,234,0.22)" />
                <path d="M91 100 H109" />
              </g>
            )}

            {/* Original mouth */}
            <path
              d="M90 115 q5 8 10 0 q5 8 10 0"
              fill="none"
              stroke="#141414"
              strokeWidth={3}
              strokeLinecap="round"
            />
          </svg>
        </button>
      </motion.div>

      <div className="font-hand text-[16px] text-[#8a2b63] leading-none mt-1">
        {sleeping ? 'zzz… tap gently' : 'tap me to pet!'}
      </div>
      <p className="my-[6px] font-semibold text-[15px] leading-[1.4] text-[#141414]">
        {mood}
      </p>

      {/* Compact Happiness & Affection bar */}
      <div className="mt-2 mb-2 px-1 text-left space-y-1">
        <div className="flex items-center justify-between text-[12px] text-[#141414]/85">
          <span>Happiness {happiness}%</span>
          <span>♥ {affection}</span>
        </div>
        <div className="h-[8px] rounded-[99px] bg-[#FBF5E6] overflow-hidden border border-[#141414]/20">
          <motion.div
            className="h-full bg-[#141414]"
            initial={false}
            animate={{ width: `${happiness}%` }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 mt-1">
        <motion.div
          key={coins}
          initial={{ scale: 1.18 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 420, damping: 20 }}
          className="font-pixel text-[20px] text-[#141414]"
        >
          {coins} coins
        </motion.div>
        <button
          type="button"
          onClick={onOpenShop}
          className="text-[12px] font-medium px-2.5 py-1 rounded-[99px] bg-[#141414] text-white border-0 transition-transform hover:-translate-y-[1px] active:scale-95"
        >
          Shelf
        </button>
      </div>
    </motion.section>
  );
}
