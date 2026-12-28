import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useMochi } from '../../context/MochiContext';
import { useHealth, type HealthMilestoneEvent } from '../../hooks/useHealth';
import { EXPO_EASE, FadeRise, WordReveal } from '../motion/MotionPrimitives';
import { WaterTrackerCard } from '../WaterTrackerCard';
import { CycleTrackerCard } from './CycleTrackerCard';
import { HaircareCard } from './HaircareCard';
import { HealthOverview } from './HealthOverview';
import { ReadingTrackerCard } from './ReadingTrackerCard';
import { RoutineTrackerCard } from './RoutineTrackerCard';
import { SelfCareCalendar } from './SelfCareCalendar';
import { WellnessJournalCard } from './WellnessJournalCard';

const SELF_CARE_NOTES = [
  'skincare, haircare, reading, and water',
  'night routine saved in IST',
  'check off rituals as you finish them',
  'consistent days build your streak',
] as const;

const AMBIENT_MOTES = [
  { left: '4%', top: '8%', size: 12, color: '#F5B8DA', dur: '7.2s', delay: '0s', kind: 'star' },
  { left: '93%', top: '12%', size: 10, color: '#F5D867', dur: '8.4s', delay: '1.1s', kind: 'star' },
  { left: '8%', top: '42%', size: 8, color: '#B6CBEA', dur: '6.8s', delay: '2.2s', kind: 'dot' },
  { left: '95%', top: '48%', size: 11, color: '#F5B8DA', dur: '9.0s', delay: '0.6s', kind: 'star' },
  { left: '5%', top: '76%', size: 9, color: '#9BAE64', dur: '8.1s', delay: '1.7s', kind: 'dot' },
  { left: '92%', top: '84%', size: 12, color: '#F5D867', dur: '7.6s', delay: '2.8s', kind: 'star' },
] as const;

const FLOATING_PETALS = [
  { left: '3%', top: '24%', color: '#F5B8DA', dur: '12s', delay: '0s', size: 13 },
  { left: '94%', top: '30%', color: '#FCE0EF', dur: '14s', delay: '3.2s', size: 12 },
  { left: '6%', top: '62%', color: '#F5B8DA', dur: '13s', delay: '5.5s', size: 11 },
  { left: '91%', top: '70%', color: '#E6F0D6', dur: '15s', delay: '1.8s', size: 12 },
] as const;

function formatLongDateIST(dateStr: string): string {
  try {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(dt);
  } catch {
    return dateStr;
  }
}

interface HealthPageProps {
  water: number;
  onSetWater: (glasses: number) => void;
}

export function HealthPage({ water, onSetWater }: HealthPageProps) {
  const { pushToast, triggerCelebration, say, triggerMode } = useMochi();
  const [noteIdx, setNoteIdx] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setNoteIdx((prev) => (prev + 1) % SELF_CARE_NOTES.length);
    }, 18000);
    return () => window.clearInterval(id);
  }, []);

  const handleMilestone = useCallback(
    (event: HealthMilestoneEvent) => {
      if (event.kind === 'all_done') {
        triggerCelebration(event.message);
        pushToast('Full Self-Care Day!', 'Every routine completed today.', '#F5B8DA');
      } else {
        triggerMode('happy', 2600);
        say(event.message, 3400);
        pushToast('Routine complete!', event.message, '#FCE3F0');
      }
    },
    [pushToast, say, triggerCelebration, triggerMode],
  );

  const health = useHealth({ onMilestone: handleMilestone });

  return (
    <motion.div
      key="health-hygiene-page"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3, ease: EXPO_EASE }}
      className="relative health-readable flex flex-col gap-[20px] w-full min-w-0 pb-[110px]"
    >
      {/* Dreamy GPU-friendly drifting pastel gradient atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <span className="health-orb-a absolute -top-24 -left-16 w-[460px] h-[460px] rounded-full" />
        <span className="health-orb-b absolute top-[18%] -right-20 w-[440px] h-[440px] rounded-full" />
        <span className="health-orb-c absolute bottom-[8%] left-[12%] w-[480px] h-[480px] rounded-full" />
        <span className="health-orb-d absolute -bottom-24 right-[10%] w-[420px] h-[420px] rounded-full" />

        {AMBIENT_MOTES.map((m, idx) => (
          <span
            key={idx}
            className="health-mote absolute"
            style={
              {
                left: m.left,
                top: m.top,
                '--m-dur': m.dur,
                '--m-delay': m.delay,
              } as CSSProperties
            }
          >
            {m.kind === 'star' ? (
              <svg width={m.size} height={m.size} viewBox="0 0 14 14">
                <path
                  d="M7 0.8l1.5 4.4L13 6.7l-4.5 1.5L7 12.6 5.5 8.2 1 6.7l4.5-1.5L7 .8z"
                  fill={m.color}
                  opacity={0.78}
                />
              </svg>
            ) : (
              <span
                className="block rounded-full"
                style={{ width: m.size, height: m.size, backgroundColor: m.color, opacity: 0.55 }}
              />
            )}
          </span>
        ))}

        {/* Delicate drifting flower petals along outer margins */}
        {FLOATING_PETALS.map((p, idx) => (
          <span
            key={`petal-${idx}`}
            className="health-petal absolute"
            style={
              {
                left: p.left,
                top: p.top,
                '--p-dur': p.dur,
                '--p-delay': p.delay,
              } as CSSProperties
            }
          >
            <svg width={p.size} height={p.size} viewBox="0 0 14 14">
              <path
                d="M7 1c3.6 1.2 5.8 4.2 5 8.2-3.4 3-7.6 2.4-9.8-1C1.4 4.8 3.8 2 7 1z"
                fill={p.color}
                stroke="rgba(138,43,99,0.2)"
                strokeWidth={0.7}
              />
            </svg>
          </span>
        ))}

        {/* Occasional delicate fluttering pastel butterfly drifting quietly in upper-right margin */}
        <span className="health-butterfly absolute right-[9%] top-[16%]">
          <svg width={26} height={20} viewBox="0 0 28 22">
            <g className="health-butterfly-wing">
              <ellipse cx={8.5} cy={9} rx={6.5} ry={5} fill="#F5B8DA" opacity={0.85} transform="rotate(-18 8.5 9)" />
              <ellipse cx={9.5} cy={14.5} rx={4.2} ry={3.4} fill="#F5D867" opacity={0.78} transform="rotate(14 9.5 14.5)" />
            </g>
            <g className="health-butterfly-wing health-butterfly-wing--right">
              <ellipse cx={19.5} cy={9} rx={6.5} ry={5} fill="#F5B8DA" opacity={0.85} transform="rotate(18 19.5 9)" />
              <ellipse cx={18.5} cy={14.5} rx={4.2} ry={3.4} fill="#B6CBEA" opacity={0.8} transform="rotate(-14 18.5 14.5)" />
            </g>
            <line x1={14} y1={5} x2={14} y2={17} stroke="#6E445A" strokeWidth={1.3} strokeLinecap="round" />
          </svg>
        </span>
      </div>

      {/* Clean Spacious Header with Shimmering Animated Typography */}
      <header className="relative z-10 space-y-2 pb-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
          <h1 className="font-serif-editorial font-bold text-[42px] sm:text-[52px] m-0 leading-[1.16] tracking-[-0.015em]">
            <WordReveal
              text="Gentle care, Ananya"
              wordClassName="health-title-shimmer"
              stagger={0.06}
              duration={0.78}
            />
          </h1>
          <motion.span
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="glass-pill rounded-[99px] bg-white/60 border border-white/85 px-3.5 py-1.5 font-soft text-[13.5px] font-bold text-[#6F2B50] whitespace-nowrap"
          >
            {formatLongDateIST(health.todayIST)} · IST
          </motion.span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 font-soft">
          <p className="m-0 text-[16px] font-bold text-[#3F2E37]">
            {health.summary.done} of {health.summary.total} rituals done today{' '}
            <span className="font-pixel text-[17px] text-[#8A2B63] tabular-nums">· {health.summary.pct}%</span>
          </p>
          <div className="min-h-[28px] py-0.5 overflow-hidden">
            <AnimatePresence mode="wait">
              <motion.span
                key={noteIdx}
                initial={{ opacity: 0, y: 6, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -6, scale: 0.96 }}
                transition={{ duration: 0.34, ease: EXPO_EASE }}
                className="font-soft health-subtitle-shimmer inline-flex items-center gap-1.5 text-[15px] font-bold tracking-[0.02em] leading-[1.45]"
              >
                <span aria-hidden="true" className="text-[12px] text-[#D46B9E] [-webkit-text-fill-color:#D46B9E]">✦</span>
                {SELF_CARE_NOTES[noteIdx]}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>
      </header>

      {/* Row 1: Full-width spacious Overview (no cramped right rail squeezing these!) */}
      <FadeRise className="relative z-10" immediate delay={0.08}>
        <HealthOverview summary={health.summary} streakInfo={health.streakInfo} />
      </FadeRise>

      {/* Row 2: Balanced 2-Column Bold Daily Routines */}
      <section
        className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-[18px] items-stretch"
        aria-label="Daily self-care routines"
      >
        <RoutineTrackerCard
          section="skincare_pm"
          title="Night skincare"
          subtitle="Unwind and nourish before sleep"
          accentBg="#FCEEF6"
          accentBorder="#E5B0CC"
          accentColor="#8A2B63"
          checkColor="#DC6AA2"
          items={health.itemsBySection.skincare_pm}
          completionMap={health.todayCompletionMap}
          allCompletions={health.completions}
          availableDates={health.availableHistoryDates}
          todayIST={health.todayIST}
          onToggle={health.toggleCompletion}
          onAdd={health.addRoutine}
          onUpdate={health.updateRoutine}
          onDelete={health.deleteRoutine}
          onReorder={health.reorderRoutine}
        />

        <RoutineTrackerCard
          section="hygiene_pm"
          title="Evening hygiene"
          subtitle="Fresh, calm reset before rest"
          accentBg="#EEF4FC"
          accentBorder="#A9C4E8"
          accentColor="#2A568C"
          checkColor="#5B96D4"
          items={health.itemsBySection.hygiene_pm}
          completionMap={health.todayCompletionMap}
          allCompletions={health.completions}
          availableDates={health.availableHistoryDates}
          todayIST={health.todayIST}
          onToggle={health.toggleCompletion}
          onAdd={health.addRoutine}
          onUpdate={health.updateRoutine}
          onDelete={health.deleteRoutine}
          onReorder={health.reorderRoutine}
        />
      </section>

      {/* Row 3: Hydration + Self-Care Calendar side-by-side with roomy widths */}
      <section
        className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-[18px] items-stretch"
        aria-label="Hydration and monthly calendar"
      >
        <div className="flex">
          <WaterTrackerCard water={water} onSetWater={onSetWater} />
        </div>
        <SelfCareCalendar
          todayIST={health.todayIST}
          getRecordsForDate={health.getRecordsForDate}
        />
      </section>

      {/* Row 4: Haircare Tracker (wide) + Cycle Tracker (neat companion) */}
      <section
        className="relative z-10 grid grid-cols-1 xl:grid-cols-12 gap-[18px] items-start"
        aria-label="Haircare and cycle tracking"
      >
        <div className="xl:col-span-8 min-w-0">
          <HaircareCard
            todayIST={health.todayIST}
            schedule={health.haircareSchedule}
            logs={health.haircareLogs}
            insights={health.haircareInsights}
            onToggleWashWeekday={health.toggleWashWeekday}
            onSetNextWashDate={health.setNextPlannedWashDate}
            onAddCustomRoutine={health.addCustomHaircareRoutine}
            onRemoveCustomRoutine={health.removeCustomHaircareRoutine}
            onAddLog={(draft) => {
              health.addHaircareLog(draft);
              pushToast('Haircare logged!', draft.title, '#B6CBEA');
            }}
            onUpdateLog={(id, draft) => {
              health.updateHaircareLog(id, draft);
              pushToast('Haircare updated', draft.title, '#B6CBEA');
            }}
            onDeleteLog={(id) => {
              health.deleteHaircareLog(id);
              pushToast('Record removed', undefined, '#FBF5E6');
            }}
          />
        </div>

        <div className="xl:col-span-4 min-w-0">
          <CycleTrackerCard
            todayIST={health.todayIST}
            cycle={health.cycle}
            onEnable={() => {
              health.setCycleEnabled(true);
              pushToast('Cycle tracker enabled', 'Stored locally on this device only.', '#FCE3F0');
            }}
            onDisableAndDelete={() => {
              health.disableAndDeleteCycleData();
              pushToast('Cycle tracker disabled', 'All saved cycle records deleted.', '#FBF5E6');
            }}
            onAddRecord={(draft) => {
              health.addCycleRecord(draft);
              pushToast('Cycle record saved', undefined, '#FCE3F0');
            }}
            onDeleteRecord={(id) => {
              health.deleteCycleRecord(id);
              pushToast('Record deleted', undefined, '#FBF5E6');
            }}
          />
        </div>
      </section>

      {/* Row 5: 30-Min Daily Reading Tracker */}
      <div className="relative z-10">
        <ReadingTrackerCard />
      </div>

      {/* Row 6: Spacious Full-Width Private Wellness Journal */}
      <div className="relative z-10">
        <WellnessJournalCard
          todayIST={health.todayIST}
          entries={health.journalEntries}
          onAdd={(draft) => {
            health.addJournalEntry(draft);
            pushToast('Journal saved', `${draft.mood} reflection recorded`, '#F5B8DA');
          }}
          onUpdate={(id, draft) => {
            health.updateJournalEntry(id, draft);
            pushToast('Journal updated', undefined, '#F5B8DA');
          }}
          onDelete={(id) => {
            health.deleteJournalEntry(id);
            pushToast('Entry removed', undefined, '#FBF5E6');
          }}
        />
      </div>
    </motion.div>
  );
}
