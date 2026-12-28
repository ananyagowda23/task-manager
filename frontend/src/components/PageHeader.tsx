import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { getCurrentMinutesIST } from '../utils/dateIST';

interface GreetingInfo {
  title: string;
  subtitle: string;
}

function getGreetingIST(): GreetingInfo {
  const hour = Math.floor(getCurrentMinutesIST() / 60) % 24;
  if (hour >= 5 && hour < 12) {
    return {
      title: 'Good morning, Ananya',
      subtitle: 'soft light, fresh page',
    };
  }
  if (hour >= 12 && hour < 17) {
    return {
      title: 'Good afternoon, Ananya',
      subtitle: 'calm pace, quiet focus',
    };
  }
  if (hour >= 17 && hour < 21) {
    return {
      title: 'Good evening, Ananya',
      subtitle: 'gentle glow, slowing down',
    };
  }
  return {
    title: 'Good night, Ananya',
    subtitle: 'stars out, time to rest',
  };
}

interface PageHeaderProps {
  tabNote: string;
  activeTab: string;
}

export function PageHeader({ tabNote, activeTab }: PageHeaderProps) {
  const [greeting, setGreeting] = useState<GreetingInfo>(() => getGreetingIST());

  useEffect(() => {
    const sync = () => {
      const next = getGreetingIST();
      setGreeting((prev) => (prev.title === next.title ? prev : next));
    };
    const id = window.setInterval(sync, 60000);
    const onVisibility = () => {
      if (!document.hidden) sync();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  return (
    <motion.header
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h1 className="font-serif-editorial font-semibold text-[40px] sm:text-[44px] m-0 leading-[1.18] tracking-[-0.015em] text-[#23191E]">
          {greeting.title}
        </h1>
        <span className="font-soft inline-flex items-center gap-1.5 text-[13.5px] font-medium tracking-[0.02em] text-[#8A2B63]/85 leading-[1.4]">
          <span aria-hidden="true" className="text-[11px] opacity-80">✦</span>
          {greeting.subtitle}
        </span>
      </div>
      <div className="mt-[6px] min-h-[22px] overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.p
            key={`${activeTab}-${tabNote}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="font-soft m-0 text-[14.5px] font-medium tracking-[0.005em] text-[#4A3841]"
          >
            {tabNote}
          </motion.p>
        </AnimatePresence>
      </div>
    </motion.header>
  );
}
