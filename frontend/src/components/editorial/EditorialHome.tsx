import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { LITRES_PER_GLASS, WATER_GOAL_GLASSES, type NavTab } from '../../data/homeData';
import { getCurrentMinutesIST, getTodayIST } from '../../utils/dateIST';
import { ClipLine, EXPO_EASE, MotionArrow, VIEWPORT_ONCE, WordReveal } from '../motion/MotionPrimitives';

function getHeroHeadlineIST(): { lines: [string, string]; tagline: [string, string] } {
  const hour = Math.floor(getCurrentMinutesIST() / 60) % 24;
  if (hour >= 5 && hour < 12) {
    return { lines: ['SOFT', 'MORNING'], tagline: ['Show Up,', 'Bloom Softly'] };
  }
  if (hour >= 12 && hour < 17) {
    return { lines: ['CALM', 'FOCUS'], tagline: ['Steady Pace,', 'Clear Mind'] };
  }
  if (hour >= 17 && hour < 21) {
    return { lines: ['GENTLE', 'EVENING'], tagline: ['Slow Down,', 'Shine Softly'] };
  }
  return { lines: ['REST', 'WELL'], tagline: ['Stars Out,', 'Peaceful Night'] };
}

function Eyebrow({ label, light = false }: { label: string; light?: boolean }) {
  return (
    <span
      className="inline-flex items-center gap-2 font-soft text-[11.5px] font-bold uppercase tracking-[0.22em]"
      style={{ color: light ? 'rgba(255, 253, 248, 0.72)' : '#6D5461' }}
    >
      <span
        aria-hidden="true"
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: light ? '#F5B8DA' : '#E07AB5' }}
      />
      {label}
    </span>
  );
}

interface EditorialHomeProps {
  ready: boolean;
  onOpenMenu: () => void;
  onSelectTab: (tab: NavTab) => void;
  onOpenFocus: () => void;
  onOpenShop: () => void;
  streak: number;
  todayCompleted: number;
  todayTotal: number;
  completionPct: number;
  water: number;
  weekHours: string;
  coins: number;
  studyTodayMin: number;
  streakCard: ReactNode;
  weeklyChart: ReactNode;
  studyTimer: ReactNode;
  waterTracker: ReactNode;
  checklist: ReactNode;
  roadmap: ReactNode;
  mochiCard: ReactNode;
  tonightCard: ReactNode;
}

const ROOM_ROWS: { num: string; title: string; desc: string; tab: NavTab; accent: string }[] = [
  {
    num: '01',
    title: 'Health & hygiene',
    desc: 'Night skincare, evening care, haircare nutrition, wellness journal & cycle tracker.',
    tab: 'Health & hygiene',
    accent: '#F5B8DA',
  },
  {
    num: '02',
    title: 'Study & roadmap',
    desc: 'Focus timer, 7 learning tracks, AI Radar & daily study goals in one studio.',
    tab: 'Study',
    accent: '#B6CBEA',
  },
  {
    num: '03',
    title: 'Internship hub',
    desc: 'Applications, notes & career prep milestones connected to your roadmap.',
    tab: 'Internship',
    accent: '#9BAE64',
  },
  {
    num: '04',
    title: 'Vision board',
    desc: 'Your dreamy pastel scrapbook for goals, places & affirmations.',
    tab: 'Vision board',
    accent: '#F5D867',
  },
];

export function EditorialHome({
  ready,
  onOpenMenu,
  onSelectTab,
  onOpenFocus,
  onOpenShop,
  streak,
  todayCompleted,
  todayTotal,
  completionPct,
  water,
  weekHours,
  coins,
  studyTodayMin,
  streakCard,
  weeklyChart,
  studyTimer,
  waterTracker,
  checklist,
  roadmap,
  mochiCard,
  tonightCard,
}: EditorialHomeProps) {
  const [heroCopy, setHeroCopy] = useState(getHeroHeadlineIST);
  const [slideIdx, setSlideIdx] = useState(0);
  const { user, profile, syncStatus, setAuthModalOpen } = useAuth();

  useEffect(() => {
    const id = window.setInterval(() => setHeroCopy(getHeroHeadlineIST()), 60000);
    return () => window.clearInterval(id);
  }, []);

  const slides = [
    {
      kicker: 'DAILY RITUALS',
      title: `${todayCompleted}/${todayTotal} habits done`,
      cta: 'Check list',
      color: '#F5B8DA',
      action: () => document.getElementById('home-checklist')?.scrollIntoView({ behavior: 'smooth' }),
    },
    {
      kicker: 'STUDY FOCUS',
      title: `${studyTodayMin} min focused today`,
      cta: 'Open focus room',
      color: '#B6CBEA',
      action: onOpenFocus,
    },
    {
      kicker: 'HYDRATION',
      title: `${(water * LITRES_PER_GLASS).toFixed(2)} of ${(WATER_GOAL_GLASSES * LITRES_PER_GLASS).toFixed(1)} L`,
      cta: 'Log water',
      color: '#F5D867',
      action: () => document.getElementById('home-today')?.scrollIntoView({ behavior: 'smooth' }),
    },
  ];

  useEffect(() => {
    if (!ready) return;
    const id = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 3800);
    return () => window.clearInterval(id);
  }, [ready, slides.length]);

  const activeSlide = slides[slideIdx];
  const waterLitres = (water * LITRES_PER_GLASS).toFixed(2);
  const waterGoalLitres = (WATER_GOAL_GLASSES * LITRES_PER_GLASS).toFixed(1);
  const waterPct = Math.min(100, Math.round((water / WATER_GOAL_GLASSES) * 100));
  const todayISTLabel = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(`${getTodayIST()}T12:00:00Z`));

  return (
    <div className="w-full flex flex-col gap-3 pb-[100px] font-soft">
      {/* ===== 1. FULL-BLEED PASTEL EDITORIAL HERO ===== */}
      <section
        className="relative isolate overflow-hidden rounded-[2rem] min-h-[calc(100svh-2.5rem)] flex flex-col border border-[#E7B6D0]/70"
        style={{
          background:
            'linear-gradient(155deg, #FCEAF3 0%, #FBF5E6 46%, #F5DCEB 100%)',
          boxShadow: '0 10px 30px rgba(138, 43, 99, 0.08)',
        }}
      >
        {/* Subtle decorative pastel atmosphere orbs & delicate geometric arc inside hero */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
          <span className="health-orb-a absolute -top-24 -left-20 w-[440px] h-[440px] rounded-full" />
          <span className="health-orb-b absolute top-[18%] -right-24 w-[440px] h-[440px] rounded-full" />
          <span className="health-orb-c absolute -bottom-24 left-[28%] w-[460px] h-[460px] rounded-full" />
          <svg
            className="hidden lg:block absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[780px] h-[780px] opacity-[0.22]"
            viewBox="0 0 600 600"
            fill="none"
          >
            <circle cx="300" cy="300" r="248" stroke="#E07AB5" strokeWidth="1" strokeDasharray="5 9" />
            <circle cx="300" cy="300" r="186" stroke="#D7C3D0" strokeWidth="1" />
          </svg>
        </div>

        {/* Transparent Editorial Header inside Hero */}
        <header className="flex items-center justify-between gap-4 px-5 sm:px-9 pt-6 sm:pt-7 text-[12px] font-bold uppercase tracking-[0.16em] text-[#2B1B23]">
          <nav className="hidden lg:flex items-center gap-7 flex-1" aria-label="Home sections">
            <a
              href="#home-today"
              className="no-underline text-[#3B2630]/85 hover:text-[#8A2B63] transition-colors"
            >
              Today
            </a>
            <a
              href="#home-checklist"
              className="no-underline text-[#3B2630]/85 hover:text-[#8A2B63] transition-colors"
            >
              Habits
            </a>
            <a
              href="#home-roadmap"
              className="no-underline text-[#3B2630]/85 hover:text-[#8A2B63] transition-colors"
            >
              Roadmap
            </a>
          </nav>

          <div className="flex items-center gap-2.5 lg:justify-center flex-1">
            <svg width={20} height={20} viewBox="0 0 24 24" aria-hidden="true">
              <circle cx={12} cy={7} r={3.4} fill="#E07AB5" />
              <circle cx={17} cy={10.5} r={3.4} fill="#E07AB5" />
              <circle cx={15} cy={16.5} r={3.4} fill="#E07AB5" />
              <circle cx={9} cy={16.5} r={3.4} fill="#E07AB5" />
              <circle cx={7} cy={10.5} r={3.4} fill="#E07AB5" />
              <circle cx={12} cy={12} r={2.6} fill="#F5D867" />
            </svg>
            <span className="text-[14px] sm:text-[15px] tracking-[0.2em] text-[#141414] whitespace-nowrap">
              Ananya’s Room
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5 flex-1">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-2 rounded-full bg-white/80 hover:bg-[#141414] hover:text-white border border-[#E6B8D0] px-3.5 py-2 text-[11.5px] font-bold uppercase tracking-[0.1em] text-[#5B2140] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span
                aria-hidden="true"
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  backgroundColor:
                    syncStatus === 'connected'
                      ? '#7C9A51'
                      : syncStatus === 'syncing'
                        ? '#E0A83F'
                        : '#C49BB0',
                }}
              />
              {user ? profile?.display_name ?? 'Account' : 'Sign in'}
            </button>
            <button
              type="button"
              onClick={() => onSelectTab('Health & hygiene')}
              className="hidden md:inline-flex items-center gap-1.5 rounded-full bg-white/80 hover:bg-[#141414] hover:text-white border border-[#E6B8D0] px-4 py-2 text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#5B2140] transition-colors cursor-pointer whitespace-nowrap"
            >
              Health &amp; hygiene
            </button>
            <button
              type="button"
              onClick={onOpenMenu}
              aria-label="Open menu"
              className="w-10 h-10 rounded-full bg-[#141414] hover:bg-[#8A2B63] border-0 flex flex-col items-center justify-center gap-[5px] transition-colors cursor-pointer shrink-0"
            >
              <span className="w-4 h-[1.5px] bg-white rounded-full block" />
              <span className="w-4 h-[1.5px] bg-white rounded-full block" />
            </button>
          </div>
        </header>

        {/* Main Balanced Hero Split: Editorial Headline + Live "Today at a Glance" Bento */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-[minmax(0,1.08fr)_minmax(340px,0.92fr)] gap-8 xl:gap-12 items-center px-5 sm:px-9 py-8 lg:py-6">
          {/* Left Column: Date Eyebrow + Monumental Headline + Crisp Intro & Primary Actions */}
          <div className="flex flex-col items-start gap-5 min-w-0">
            <motion.span
              initial={{ opacity: 0, y: 12 }}
              animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
              transition={{ delay: 0.02, duration: 0.55, ease: EXPO_EASE }}
              className="inline-flex items-center gap-2 rounded-full bg-white/75 border border-[#E7BDD3] px-3.5 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.18em] text-[#6B2B4E]"
            >
              <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#E07AB5]" />
              {todayISTLabel} · IST
            </motion.span>

            <h1 className="font-serif-editorial m-0 uppercase font-bold leading-[0.87] tracking-[-0.025em] text-[#22141B] text-[clamp(3.3rem,8.4vw,7.4rem)]">
              <ClipLine text={heroCopy.lines[0]} ready={ready} delay={0.06} duration={0.95} />
              <ClipLine text={heroCopy.lines[1]} ready={ready} delay={0.18} duration={1.0} />
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
              transition={{ delay: 0.34, duration: 0.6, ease: EXPO_EASE }}
              className="m-0 max-w-[44ch] text-[15.5px] sm:text-[16.5px] font-normal leading-[1.58] text-[#4E3542]"
            >
              Your quiet pastel workspace for daily habits, gentle self-care, deep study sessions, and steady internship momentum.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 16 }}
              transition={{ delay: 0.44, duration: 0.6, ease: EXPO_EASE }}
              className="flex flex-wrap items-center gap-3 pt-1"
            >
              <button
                type="button"
                onClick={() => document.getElementById('home-today')?.scrollIntoView({ behavior: 'smooth' })}
                className="group inline-flex items-center gap-2 rounded-full bg-[#141414] hover:bg-[#8A2B63] text-[#FFFDF8] border-0 px-6 py-3 text-[12.5px] font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer shadow-[0_8px_20px_rgba(20,20,20,0.14)]"
              >
                <span>Start today</span>
                <MotionArrow size={15} className="rotate-90" />
              </button>
              <button
                type="button"
                onClick={onOpenFocus}
                className="group inline-flex items-center gap-2 rounded-full bg-white/85 hover:bg-[#FCEAF3] text-[#5B2140] border border-[#E4B4CD] px-5 py-3 text-[12.5px] font-semibold uppercase tracking-[0.12em] transition-colors cursor-pointer"
              >
                <span>Focus room</span>
                <MotionArrow size={15} />
              </button>
            </motion.div>
          </div>

          {/* Right Column: Live "Today at a Glance" Pastel Bento Panel */}
          <motion.aside
            initial={{ opacity: 0, y: 22 }}
            animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 22 }}
            transition={{ delay: 0.36, duration: 0.68, ease: EXPO_EASE }}
            aria-label="Today at a glance"
            className="w-full max-w-[560px] lg:ml-auto rounded-[2rem] bg-[#FFFDF8]/78 border border-[#E7BDD3] p-5 sm:p-6 shadow-[0_14px_38px_rgba(138,43,99,0.09)] flex flex-col gap-5"
          >
            {/* Panel header + gentle overall completion bar */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <Eyebrow label="Today at a glance" />
                <span className="font-pixel text-[19px] font-bold text-[#8A2B63] tabular-nums">
                  {completionPct}%
                </span>
              </div>
              <div className="h-[7px] w-full rounded-full bg-[#F3E2EB] overflow-hidden">
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: Math.max(0.03, completionPct / 100) }}
                  transition={{ delay: 0.55, duration: 0.9, ease: EXPO_EASE }}
                  className="h-full origin-left rounded-full"
                  style={{ background: 'linear-gradient(90deg, #E07AB5 0%, #F5D867 60%, #9BAE64 100%)' }}
                />
              </div>
            </div>

            {/* 2×2 Live Pastel Stat Tiles */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => document.getElementById('home-checklist')?.scrollIntoView({ behavior: 'smooth' })}
                className="room-card group rounded-[1.25rem] border border-[#ECC3D9] p-4 text-left flex flex-col justify-between gap-2.5 cursor-pointer"
                style={{ background: 'linear-gradient(155deg, #FEF2F8 0%, #FCE2F0 100%)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#7D3A5D]">
                    Little things
                  </span>
                  <MotionArrow size={14} className="text-[#8A2B63]" />
                </div>
                <div>
                  <span className="font-pixel text-[30px] sm:text-[34px] font-bold leading-none text-[#22141B] tabular-nums">
                    {todayCompleted}/{todayTotal}
                  </span>
                  <span className="block mt-1 text-[12px] text-[#6B4458]">
                    {todayCompleted === todayTotal && todayTotal > 0 ? 'All done today!' : `${Math.max(0, todayTotal - todayCompleted)} left today`}
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => document.getElementById('home-today')?.scrollIntoView({ behavior: 'smooth' })}
                className="room-card group rounded-[1.25rem] border border-[#ECD68F] p-4 text-left flex flex-col justify-between gap-2.5 cursor-pointer"
                style={{ background: 'linear-gradient(155deg, #FFFBEF 0%, #FDF0B8 100%)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#6E5419]">
                    Hydration
                  </span>
                  <MotionArrow size={14} className="text-[#6E5419]" />
                </div>
                <div>
                  <span className="font-pixel text-[30px] sm:text-[34px] font-bold leading-none text-[#22141B] tabular-nums">
                    {waterLitres}L
                  </span>
                  <span className="block mt-1 text-[12px] text-[#6E5A28]">
                    {waterPct}% of {waterGoalLitres} L goal
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={onOpenFocus}
                className="room-card group rounded-[1.25rem] border border-[#BFD3EE] p-4 text-left flex flex-col justify-between gap-2.5 cursor-pointer"
                style={{ background: 'linear-gradient(155deg, #F1F6FD 0%, #DBE8F8 100%)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#284E7D]">
                    Study focus
                  </span>
                  <MotionArrow size={14} className="text-[#284E7D]" />
                </div>
                <div>
                  <span className="font-pixel text-[30px] sm:text-[34px] font-bold leading-none text-[#14253B] tabular-nums">
                    {studyTodayMin}m
                  </span>
                  <span className="block mt-1 text-[12px] text-[#3B5C85]">
                    {weekHours}h logged this week
                  </span>
                </div>
              </button>

              <button
                type="button"
                onClick={onOpenShop}
                className="room-card group rounded-[1.25rem] border border-[#C6D5AE] p-4 text-left flex flex-col justify-between gap-2.5 cursor-pointer"
                style={{ background: 'linear-gradient(155deg, #F4F8EC 0%, #E1ECD0 100%)' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#435B27]">
                    Mochi coins
                  </span>
                  <MotionArrow size={14} className="text-[#435B27]" />
                </div>
                <div>
                  <span className="font-pixel text-[30px] sm:text-[34px] font-bold leading-none text-[#243314] tabular-nums">
                    {coins}
                  </span>
                  <span className="block mt-1 text-[12px] text-[#4D6333]">
                    Visit Mochi Shelf
                  </span>
                </div>
              </button>
            </div>

            {/* Quick-jump rooms strip */}
            <div className="pt-3 border-t border-[#ECDBE4] space-y-2.5">
              <span className="block text-[10.5px] font-semibold uppercase tracking-[0.18em] text-[#7D5E6D]">
                Jump into a room
              </span>
              <div className="flex flex-wrap gap-2">
                {ROOM_ROWS.map((row) => (
                  <button
                    key={row.tab}
                    type="button"
                    onClick={() => onSelectTab(row.tab)}
                    className="group inline-flex items-center gap-1.5 rounded-full bg-white hover:bg-[#141414] hover:text-[#FFFDF8] border border-[#E4D1DB] px-3.5 py-1.5 text-[12px] font-medium text-[#3B2630] transition-colors cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: row.accent }}
                    />
                    <span>{row.title}</span>
                  </button>
                ))}
              </div>
            </div>
          </motion.aside>
        </div>

        {/* Minimal Editorial Hairline Divider */}
        <div className="px-5 sm:px-9 flex items-center gap-4 text-[#C99AB2]" aria-hidden="true">
          <span className="flex-1 h-px bg-[#E5C5D6]" />
          <span className="text-[11px] leading-none">✦</span>
          <span className="flex-1 h-px bg-[#E5C5D6]" />
        </div>

        {/* Bottom Hero Row: Stacked Tagline + Auto-Cycling Pastel Cards */}
        <div className="px-5 sm:px-9 pb-7 sm:pb-9 pt-5 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <p className="font-serif-editorial m-0 text-[clamp(1.9rem,3.6vw,3rem)] font-bold uppercase leading-[0.96] tracking-[-0.015em] text-[#6B2B4E]">
            <ClipLine text={heroCopy.tagline[0]} ready={ready} delay={0.32} duration={0.85} />
            <ClipLine text={heroCopy.tagline[1]} ready={ready} delay={0.44} duration={0.85} />
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3.5">
            {/* Auto-cycling Snapshot Slider Card */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
              transition={{ delay: 0.56, duration: 0.55, ease: EXPO_EASE }}
              className="w-full sm:w-[258px] flex flex-col gap-2.5"
            >
              <div className="rounded-[1.5rem] bg-[#FFFDF8]/88 border border-[#E7BDD3] p-3.5 shadow-[0_8px_24px_rgba(138,43,99,0.08)] min-h-[88px] flex items-center gap-3">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={slideIdx}
                    initial={{ opacity: 0, y: 12, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -10, scale: 0.96 }}
                    transition={{ duration: 0.3, ease: EXPO_EASE }}
                    className="flex items-center gap-3 w-full"
                  >
                    <span
                      className="w-12 h-12 rounded-[14px] shrink-0 flex items-center justify-center font-pixel text-[18px] text-[#141414] border border-black/10"
                      style={{ backgroundColor: activeSlide.color }}
                    >
                      {slideIdx === 0 ? `${completionPct}%` : slideIdx === 1 ? `${studyTodayMin}m` : `${water}`}
                    </span>
                    <div className="min-w-0">
                      <span className="block text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#7E526A]">
                        {activeSlide.kicker}
                      </span>
                      <span className="block text-[14.5px] font-bold text-[#141414] truncate">
                        {activeSlide.title}
                      </span>
                      <button
                        type="button"
                        onClick={activeSlide.action}
                        className="mt-0.5 bg-transparent border-0 p-0 text-[12px] font-bold underline underline-offset-2 text-[#8A2B63] cursor-pointer"
                      >
                        {activeSlide.cta} →
                      </button>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="flex items-center gap-1.5 pl-2" aria-label="Snapshot slides">
                {slides.map((s, i) => (
                  <button
                    key={s.kicker}
                    type="button"
                    aria-label={`Show ${s.kicker}`}
                    aria-current={slideIdx === i ? 'true' : undefined}
                    onClick={() => setSlideIdx(i)}
                    className="h-1.5 rounded-full border-0 p-0 transition-all cursor-pointer"
                    style={{
                      width: slideIdx === i ? '22px' : '6px',
                      backgroundColor: slideIdx === i ? '#8A2B63' : '#DFB9CD',
                    }}
                  />
                ))}
              </div>
            </motion.div>

            {/* Membership-Style Live Streak Card */}
            <motion.article
              initial={{ opacity: 0, y: 24 }}
              animate={ready ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 }}
              transition={{ delay: 0.68, duration: 0.55, ease: EXPO_EASE }}
              className="w-full sm:w-[228px] rounded-[1.5rem] bg-[#141414] text-[#FFFDF8] p-4 flex flex-col justify-between gap-3 shadow-[0_12px_28px_rgba(20,20,20,0.16)]"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-pixel text-[34px] font-bold leading-none text-[#F5D867] tabular-nums">
                  {streak}d
                </span>
                <div className="flex -space-x-2">
                  {['#F5B8DA', '#F5D867', '#B6CBEA', '#9BAE64'].map((c) => (
                    <span
                      key={c}
                      aria-hidden="true"
                      className="w-5 h-5 rounded-full border-2 border-[#141414]"
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between text-[12px] font-semibold text-white/80">
                <span>{todayCompleted} of {todayTotal} done</span>
                <span className="text-[#F5B8DA]">{weekHours}h wk</span>
              </div>
            </motion.article>
          </div>
        </div>
      </section>

      {/* ===== 2. EDITORIAL MOCHI & TONIGHT SPOTLIGHT (Ghost Words Band) ===== */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.55, ease: EXPO_EASE }}
        className="relative isolate overflow-hidden rounded-[2rem] bg-[#FFFDF8] border border-[#EAD9E2] px-5 sm:px-9 py-10 sm:py-12"
      >
        {/* Top badges row */}
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="w-[116px] h-[116px] rounded-full bg-[#FBF5E6] border border-[#E7D8BE] flex flex-col items-center justify-center text-center shrink-0">
            <span className="font-pixel text-[26px] font-bold text-[#141414] leading-none tabular-nums">
              {completionPct}%
            </span>
            <span className="mt-1 text-[10.5px] font-bold text-[#6E5648] leading-tight max-w-[80px]">
              Today’s gentle pace
            </span>
          </div>

          <article className="max-w-[420px] rounded-[1.5rem] bg-[#FBF5E6] border border-[#EBDAC3] p-4 sm:p-5 flex items-start gap-3.5">
            <span className="rounded-[12px] bg-[#FFFDF8] border border-[#E5D3BA] px-3 py-1.5 font-pixel text-[18px] text-[#8A2B63] shrink-0">
              #01
            </span>
            <div>
              <h2 className="font-serif-editorial m-0 text-[22px] font-bold text-[#22151C] leading-tight">
                Your cozy command room
              </h2>
              <p className="m-0 mt-1 text-[13px] text-[#66505A] leading-relaxed">
                Small daily habits, gentle self-care, focus sessions, and Mochi cheering beside you.
              </p>
            </div>
          </article>
        </div>

        {/* Oversized Ghost Words behind Mochi & Tonight */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none hidden md:flex flex-col gap-2 my-6 opacity-90"
        >
          <div className="flex justify-between font-serif-editorial uppercase font-bold text-[clamp(3.6rem,7.2vw,6.4rem)] leading-[0.88] tracking-[-0.02em]">
            <span className="text-[#EDE0E6]">Calm</span>
            <span className="text-[#EDE0E6]">Daily</span>
          </div>
          <div className="flex justify-between font-serif-editorial uppercase font-bold text-[clamp(3.6rem,7.2vw,6.4rem)] leading-[0.88] tracking-[-0.02em]">
            <span className="text-[#23151C]">Mochi</span>
            <span className="text-[#EDE0E6]">Ritual</span>
          </div>
        </div>

        {/* Centered Live Mochi Card + Tonight's Reminders */}
        <div className="relative z-10 mt-4 md:-mt-40 grid grid-cols-1 md:grid-cols-2 gap-5 max-w-[780px] mx-auto items-stretch">
          <div className="md:rotate-[2deg] hover:rotate-0 transition-transform duration-300">
            {mochiCard}
          </div>
          <div className="md:-rotate-[1.5deg] hover:rotate-0 transition-transform duration-300 flex flex-col">
            {tonightCard}
          </div>
        </div>
      </motion.section>

      {/* ===== 3. TODAY'S RHYTHM BENTO (Streak, Graph, Timer, Water) ===== */}
      <motion.section
        id="home-today"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: 0.58, ease: EXPO_EASE }}
        className="rounded-[2rem] bg-[#FBF5E6]/92 border border-[#EADBC8] px-5 sm:px-9 py-10 sm:py-12 space-y-6"
      >
        <div className="space-y-2">
          <Eyebrow label="Today’s rhythm" />
          <h2 className="font-serif-editorial m-0 text-[36px] sm:text-[48px] font-bold leading-[0.96] tracking-[-0.02em] text-[#22151C]">
            <WordReveal text="Small steps, real progress" inView stagger={0.05} />
          </h2>
        </div>

        <div className="flex flex-wrap gap-[16px]">
          {streakCard}
          {weeklyChart}
        </div>

        <div className="flex flex-wrap gap-[16px]">
          {studyTimer}
          {waterTracker}
        </div>
      </motion.section>

      {/* ===== 4. TODAY'S LITTLE THINGS ===== */}
      <motion.section
        id="home-checklist"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.55, ease: EXPO_EASE }}
        className="rounded-[2rem] bg-[#FFFDF8] border border-[#EBD2E0] px-5 sm:px-9 py-10 sm:py-12 space-y-5"
      >
        <Eyebrow label="Daily checklist" />
        {checklist}
      </motion.section>

      {/* ===== 5. INTERNSHIP ROADMAP + NUMBERED ROOM LIST ===== */}
      <motion.section
        id="home-roadmap"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: 0.58, ease: EXPO_EASE }}
        className="rounded-[2rem] bg-[#F4F7EE] border border-[#C9D7B2] px-5 sm:px-9 py-10 sm:py-12 space-y-7"
      >
        <div className="space-y-2">
          <Eyebrow label="Career & rooms" />
          <h2 className="font-serif-editorial m-0 text-[36px] sm:text-[48px] font-bold leading-[0.96] tracking-[-0.02em] text-[#253316]">
            <WordReveal text="Built for your journey" inView stagger={0.05} />
          </h2>
        </div>

        {roadmap}

        {/* Baseline-style Numbered Interactive Room Rows */}
        <ul className="list-none m-0 p-0">
          {ROOM_ROWS.map((row) => (
            <li
              key={row.num}
              className="border-t border-[#C9D6B5] last:border-b"
            >
              <button
                type="button"
                onClick={() => onSelectTab(row.tab)}
                className="group w-full bg-transparent border-0 py-5 px-2 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-white/55 transition-colors rounded-[12px]"
              >
                <div className="flex items-center gap-4 sm:gap-6 min-w-0">
                  <span className="font-pixel text-[14px] text-[#64784B] w-8 shrink-0">
                    {row.num}
                  </span>
                  <div className="min-w-0">
                    <span className="font-serif-editorial block text-[26px] sm:text-[32px] font-bold leading-tight text-[#253316]">
                      {row.title}
                    </span>
                    <span className="block text-[13.5px] text-[#51633B] mt-0.5 truncate sm:whitespace-normal">
                      {row.desc}
                    </span>
                  </div>
                </div>
                <span
                  className="w-11 h-11 rounded-full shrink-0 border border-[#C0D1A5] flex items-center justify-center transition-colors group-hover:border-[#141414] text-[#141414]"
                  style={{ backgroundColor: `${row.accent}44` }}
                >
                  <MotionArrow size={18} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </motion.section>

      {/* ===== 6. 4-UP DARK STATS BAND (Ink + Pastel Pink/Butter/Sky/Sage) ===== */}
      <motion.section
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: 0.58, ease: EXPO_EASE }}
        className="rounded-[2rem] bg-[#141414] text-[#FFFDF8] px-5 sm:px-9 py-12 sm:py-16 space-y-8"
      >
        <div className="space-y-2">
          <Eyebrow label="By the numbers" light />
          <h2 className="font-serif-editorial m-0 text-[36px] sm:text-[48px] font-bold leading-[0.96] tracking-[-0.02em]">
            <WordReveal text="A room that keeps score" inView stagger={0.045} />
          </h2>
        </div>

        <dl className="m-0 grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-8">
          {[
            { value: `${streak}`, label: 'Current streak days', color: '#F5D867' },
            { value: `${todayCompleted}/${todayTotal}`, label: 'Little things today', color: '#F5B8DA' },
            { value: `${waterLitres}L`, label: 'Water logged today', color: '#B6CBEA' },
            { value: `${coins}`, label: 'Coins earned with Mochi', color: '#9BAE64' },
          ].map((stat) => (
            <div key={stat.label} className="border-t border-white/20 pt-4">
              <dt className="text-[13px] font-semibold text-white/65">{stat.label}</dt>
              <dd
                className="m-0 mt-2 font-pixel text-[40px] sm:text-[52px] font-bold leading-none tabular-nums"
                style={{ color: stat.color }}
              >
                {stat.value}
              </dd>
            </div>
          ))}
        </dl>
      </motion.section>

      {/* ===== 7. EDITORIAL DARK FOOTER ===== */}
      <footer className="rounded-[2rem] bg-[#141414] text-[#FFFDF8] px-5 sm:px-9 py-12 sm:py-14 space-y-10">
        <div className="border-b border-white/15 pb-9 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="space-y-2">
            <Eyebrow label="Keep glowing" light />
            <p className="font-serif-editorial m-0 text-[40px] sm:text-[54px] font-bold leading-[0.94] tracking-[-0.02em]">
              Ready for tomorrow?
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onSelectTab('Health & hygiene')}
              className="rounded-full bg-[#F5B8DA] hover:bg-[#F5D867] text-[#141414] border-0 px-6 py-3 text-[13px] font-bold uppercase tracking-[0.08em] cursor-pointer transition-colors"
            >
              Self-care room →
            </button>
            <button
              type="button"
              onClick={onOpenShop}
              className="rounded-full bg-white/12 hover:bg-white/22 text-white border border-white/20 px-6 py-3 text-[13px] font-bold uppercase tracking-[0.08em] cursor-pointer transition-colors"
            >
              Mochi Shelf
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 text-[13px] text-white/60">
          <span>© 2026 Ananya’s Room · built for calm everyday progress.</span>
          <div className="flex flex-wrap gap-5">
            {(['Home', 'Health & hygiene', 'Study', 'Internship', 'Vision board'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onSelectTab(t)}
                className="bg-transparent border-0 p-0 text-[13px] text-white/75 hover:text-[#F5B8DA] cursor-pointer transition-colors"
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
