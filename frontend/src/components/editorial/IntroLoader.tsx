import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CURTAIN_EASE, EXPO_EASE } from '../motion/MotionPrimitives';

interface IntroLoaderProps {
  onReady: () => void;
}

const SESSION_KEY = 'ananyas-room-loader-seen';
const MIN_VISIBLE_MS = 950;
const EXIT_MS = 680;

export function IntroLoader({ onReady }: IntroLoaderProps) {
  const [exiting, setExiting] = useState(false);
  const [gone, setGone] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(SESSION_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (gone) {
      onReady();
      return;
    }

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const minDelay = prefersReduced ? 180 : MIN_VISIBLE_MS;
    const exitDuration = prefersReduced ? 120 : EXIT_MS;

    const t1 = window.setTimeout(() => {
      try {
        window.sessionStorage.setItem(SESSION_KEY, '1');
      } catch {
        // Ignore storage errors
      }
      onReady();
      setExiting(true);
    }, minDelay);

    const t2 = window.setTimeout(() => {
      setGone(true);
    }, minDelay + exitDuration);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [gone, onReady]);

  if (gone) return null;

  return (
    <motion.div
      aria-hidden={exiting}
      initial={{ y: '0%' }}
      animate={{ y: exiting ? '-105%' : '0%' }}
      transition={{ duration: 0.68, ease: CURTAIN_EASE }}
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-7 bg-[#141414] text-[#FFFDF8]"
    >
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.52, ease: EXPO_EASE }}
        className="flex items-center gap-3"
      >
        <svg width={26} height={26} viewBox="0 0 24 24" aria-hidden="true">
          <circle cx={12} cy={7} r={3.4} fill="#F5B8DA" />
          <circle cx={17} cy={10.5} r={3.4} fill="#F5B8DA" />
          <circle cx={15} cy={16.5} r={3.4} fill="#F5B8DA" />
          <circle cx={9} cy={16.5} r={3.4} fill="#F5B8DA" />
          <circle cx={7} cy={10.5} r={3.4} fill="#F5B8DA" />
          <circle cx={12} cy={12} r={2.8} fill="#F5D867" />
        </svg>
        <span className="font-soft text-[22px] font-bold uppercase tracking-[0.22em]">
          Ananya’s Room
        </span>
      </motion.div>

      <div className="w-[168px] h-[2px] rounded-full bg-white/20 overflow-hidden">
        <motion.div
          initial={{ scaleX: 0 }}
          animate={{ scaleX: 1 }}
          transition={{ delay: 0.1, duration: 0.82, ease: CURTAIN_EASE }}
          className="h-full origin-left rounded-full"
          style={{ background: 'linear-gradient(90deg, #F5B8DA 0%, #F5D867 100%)' }}
        />
      </div>
    </motion.div>
  );
}
