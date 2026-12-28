import { motion } from 'framer-motion';
import type { NavTab } from '../data/homeData';

interface PageViewPlaceholderProps {
  tab: Exclude<NavTab, 'Home'>;
  onReturnHome: () => void;
  children?: React.ReactNode;
}

const TAB_COPY: Record<
  Exclude<NavTab, 'Home'>,
  { title: string; subtitle: string; hint: string; color: string }
> = {
  'Health & hygiene': {
    title: 'Health & hygiene',
    subtitle: 'Full screen comes next — stay hydrated with Mochi below.',
    hint: 'Mochi walked right over to keep you company!',
    color: '#F5D867',
  },
  Study: {
    title: 'Study room',
    subtitle: 'Full screen comes next — your live timer is ready here.',
    hint: 'Mochi grabbed a little book and sat beside your timer.',
    color: '#B6CBEA',
  },
  Internship: {
    title: 'Internship hub',
    subtitle: 'Applications, notes, and milestones come in a future phase.',
    hint: 'Mochi is cheering for every application!',
    color: '#F5B8DA',
  },
  'Vision board': {
    title: 'Vision board',
    subtitle: 'Your dreamy pinboard and goals come in a future phase.',
    hint: 'Collecting bright ideas for your future self.',
    color: '#F5B8DA',
  },
};

export function PageViewPlaceholder({
  tab,
  onReturnHome,
  children,
}: PageViewPlaceholderProps) {
  const copy = TAB_COPY[tab];

  return (
    <motion.div
      key={tab}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="flex flex-col gap-[16px]"
    >
      <header>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="font-script font-normal text-[38px] m-0 leading-[1.2] text-[#141414]">
            {copy.title}
          </h1>
          <span className="font-hand text-[20px] text-[#8a2b63] leading-none">
            {copy.hint}
          </span>
        </div>
        <p className="mt-[6px] mb-0 text-[16px] text-[#141414]">{copy.subtitle}</p>
      </header>

      {children}

      <section
        className="room-card rounded-[22px] p-[20px] border-2 border-dashed border-[#e07ab5]"
        style={{ backgroundColor: copy.color === '#FBF5E6' ? '#fff' : '#fff' }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-pixel m-0 text-[22px] font-medium text-[#141414]">
              Coming soon
            </h2>
            <p className="m-0 mt-1 text-[15px] text-[#141414]/80">
              This page will be built after your review of Home and Mochi. Notice Mochi
              stayed mounted and walked with you!
            </p>
          </div>
          <button
            type="button"
            onClick={onReturnHome}
            className="min-h-[44px] px-[20px] border-0 rounded-[99px] bg-[#141414] text-white transition-transform hover:-translate-y-[1px] active:scale-95"
          >
            Back to Home
          </button>
        </div>
      </section>
    </motion.div>
  );
}
