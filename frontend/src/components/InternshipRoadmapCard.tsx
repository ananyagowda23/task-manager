import { useEffect, useId, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ROADMAP_TOPICS } from '../data/homeData';

interface RoadmapTopicState {
  name: string;
  progress: number; // 0..100
  notes: string;
}

const STORAGE_KEY = 'ananyas-room-roadmap-v1';

const INITIAL_ROADMAP: RoadmapTopicState[] = ROADMAP_TOPICS.map((t) => ({
  name: t.name,
  progress: parseInt(t.pct, 10) || 0,
  notes: '',
}));

const NODE_POSITIONS = [
  { xPct: 12.5, yPct: 60 },
  { xPct: 37.5, yPct: 30 },
  { xPct: 62.5, yPct: 64 },
  { xPct: 87.5, yPct: 33 },
] as const;

const JOURNEY_PATH =
  'M 80 78 C 145 78, 175 39, 240 39 C 305 39, 335 83, 400 83 C 465 83, 495 43, 560 43';

function loadRoadmap(): RoadmapTopicState[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_ROADMAP;
    const parsed = JSON.parse(raw) as Partial<RoadmapTopicState>[];
    if (!Array.isArray(parsed) || parsed.length !== INITIAL_ROADMAP.length) {
      return INITIAL_ROADMAP;
    }
    return INITIAL_ROADMAP.map((base, idx) => {
      const saved = parsed[idx];
      return {
        name: base.name,
        progress:
          typeof saved?.progress === 'number'
            ? Math.max(0, Math.min(100, Math.round(saved.progress)))
            : base.progress,
        notes: typeof saved?.notes === 'string' ? saved.notes : '',
      };
    });
  } catch {
    return INITIAL_ROADMAP;
  }
}

function TopicIcon({ name, color }: { name: string; color: string }) {
  const props = {
    width: 18,
    height: 18,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: 1.9,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  };

  if (name === 'SQL') {
    return (
      <svg {...props}>
        <ellipse cx={12} cy={6} rx={7} ry={3} />
        <path d="M5 6v6c0 1.66 3.13 3 7 3s7-1.34 7-3V6" />
        <path d="M5 12v6c0 1.66 3.13 3 7 3s7-1.34 7-3v-6" />
      </svg>
    );
  }
  if (name === 'Python') {
    return (
      <svg {...props}>
        <polyline points="8 8 4 12 8 16" />
        <polyline points="16 8 20 12 16 16" />
        <line x1={13.5} y1={5.5} x2={10.5} y2={18.5} />
      </svg>
    );
  }
  if (name === 'Statistics') {
    return (
      <svg {...props}>
        <line x1={4} y1={19} x2={20} y2={19} />
        <path d="M5 17c2.5-1 3.5-9 7-9s4.5 8 7 9" />
      </svg>
    );
  }
  return (
    <svg {...props}>
      <rect x={4} y={4} width={6} height={6} rx={1.5} />
      <rect x={14} y={4} width={6} height={6} rx={1.5} />
      <rect x={9} y={14} width={6} height={6} rx={1.5} />
      <path d="M7 10v2.5a1.5 1.5 0 0 0 1.5 1.5H12M17 10v2.5a1.5 1.5 0 0 1-1.5 1.5H12" />
    </svg>
  );
}

interface InternshipRoadmapCardProps {
  onMilestoneChange?: (topicName: string, completedTopic: boolean, allDone: boolean) => void;
}

export function InternshipRoadmapCard({ onMilestoneChange }: InternshipRoadmapCardProps) {
  const uid = useId().replace(/:/g, '');
  const [topics, setTopics] = useState<RoadmapTopicState[]>(() => loadRoadmap());
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(topics));
    } catch {
      // Ignore storage quota / private mode errors
    }
  }, [topics]);

  const summary = useMemo(() => {
    const total = topics.length;
    const completedCount = topics.filter((t) => t.progress >= 100).length;
    const overallPct =
      total > 0
        ? Math.round(topics.reduce((sum, t) => sum + t.progress, 0) / total)
        : 0;
    const incomplete = topics
      .map((t, i) => ({ ...t, idx: i }))
      .filter((t) => t.progress < 100);

    // Current = highest-progress incomplete milestone (or null when all done)
    const current =
      incomplete.length > 0
        ? [...incomplete].sort((a, b) => b.progress - a.progress || a.idx - b.idx)[0]
        : null;

    // Next = next incomplete milestone after current in journey order
    const next =
      current && incomplete.length > 1
        ? incomplete.find((t) => t.idx > current.idx) ??
          incomplete.find((t) => t.idx !== current.idx) ??
          null
        : null;

    return { total, completedCount, overallPct, current, next, allDone: completedCount === total };
  }, [topics]);

  const updateProgress = (idx: number, nextValue: number) => {
    const clamped = Math.max(0, Math.min(100, Math.round(nextValue)));
    setTopics((prev) => {
      const target = prev[idx];
      if (!target || target.progress === clamped) return prev;
      const wasDone = target.progress >= 100;
      const next = prev.map((t, i) => (i === idx ? { ...t, progress: clamped } : t));
      const nowAllDone = next.every((t) => t.progress >= 100);
      const justCompletedTopic = !wasDone && clamped >= 100;
      onMilestoneChange?.(target.name, justCompletedTopic, justCompletedTopic && nowAllDone);
      return next;
    });
  };

  const updateNotes = (idx: number, notes: string) => {
    setTopics((prev) => prev.map((t, i) => (i === idx ? { ...t, notes } : t)));
  };

  const selectedTopic = selectedIdx !== null ? topics[selectedIdx] : null;
  const ringR = 23;
  const ringC = 2 * Math.PI * ringR;

  return (
    <motion.section
      className="room-roadmap-card room-card font-soft"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay: 0.26, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Internship roadmap journey"
    >
      {/* Delicate corner leaf & star accents */}
      <svg
        aria-hidden="true"
        width={68}
        height={52}
        viewBox="0 0 68 52"
        className="pointer-events-none absolute top-1.5 right-2 opacity-70"
      >
        <g className="roadmap-leaf-sway">
          <path
            d="M54 32c0-10-6-18-16-20 0 11 6 19 16 20z"
            fill="#9BAE64"
            opacity={0.45}
          />
          <path
            d="M54 32c5-6 9-12 9-19-6 2-10 9-9 19z"
            fill="#7D994F"
            opacity={0.45}
          />
        </g>
        <path
          d="M24 11l1.2 3.4 3.4 1.2-3.4 1.2L24 20l-1.2-3.2L19.4 15.6l3.4-1.2L24 11z"
          fill="#FFFDF8"
          className="roadmap-sparkle"
        />
        <circle cx={38} cy={22} r={2.2} fill="#F5B8DA" opacity={0.85} />
      </svg>

      {/* Header & Real Progress Summary */}
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <h2 className="font-serif-editorial m-0 text-[28px] sm:text-[31px] font-bold leading-[1.02] tracking-[-0.01em] text-[#283618]">
              Internship roadmap
            </h2>
            <span className="rounded-[99px] bg-[#FFFDF8]/90 border border-[#C2D2AA] px-2.5 py-[2px] text-[12px] font-semibold text-[#3C5123] tabular-nums whitespace-nowrap">
              {summary.completedCount}/{summary.total} milestones · {summary.overallPct}%
            </span>
          </div>

          <p className="m-0 mt-1 text-[13px] font-medium text-[#44572C]">
            {summary.allDone ? (
              <span className="text-[#8A2B63] font-semibold">
                Every milestone reached — wonderful journey!
              </span>
            ) : (
              <>
                Current:{' '}
                <strong className="font-bold text-[#283618]">
                  {summary.current?.name} ({summary.current?.progress}%)
                </strong>
                {summary.next && (
                  <>
                    {' '}· Next:{' '}
                    <strong className="font-semibold text-[#3C5123]">{summary.next.name}</strong>
                  </>
                )}
              </>
            )}
          </p>
        </div>

        <span className="text-[12px] font-semibold text-[#6F2B50] bg-[#FCE8F2]/85 border border-[#EBC4D8] rounded-[99px] px-2.5 py-[3px] whitespace-nowrap">
          tap a milestone
        </span>
      </div>

      {/* Illustrated Winding Journey Path (Desktop / Tablet >= sm) */}
      <div className="relative z-10 rounded-[18px] bg-[#FFFDF8]/80 border border-[#C7D6B1] px-2 pt-3 pb-11 hidden sm:block">
        <div className="relative w-full h-[130px]">
          <svg
            viewBox="0 0 640 130"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={`${uid}-path-grad`} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#7C9A51" />
                <stop offset="55%" stopColor="#9BAE64" />
                <stop offset="100%" stopColor="#DF7AA9" />
              </linearGradient>
            </defs>

            {/* Tiny meadow botanical accents */}
            <circle cx={155} cy={104} r={3} fill="#F5B8DA" opacity={0.65} />
            <circle cx={320} cy={22} r={2.6} fill="#F5D867" opacity={0.85} />
            <circle cx={478} cy={108} r={3} fill="#B6CBEA" opacity={0.7} />
            <path d="M126 106q6-8 12-4-4 8-12 4z" fill="#9BAE64" opacity={0.42} />
            <path d="M448 26q5-7 11-3-3 7-11 3z" fill="#9BAE64" opacity={0.4} />

            {/* Soft dashed winding trail */}
            <path
              d={JOURNEY_PATH}
              fill="none"
              stroke="#CAD6BA"
              strokeWidth={6}
              strokeLinecap="round"
              strokeDasharray="2 10"
            />

            {/* Animated progress path */}
            <motion.path
              d={JOURNEY_PATH}
              fill="none"
              stroke={`url(#${uid}-path-grad)`}
              strokeWidth={5.5}
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: Math.max(0.03, summary.overallPct / 100) }}
              transition={{ duration: 0.95, ease: [0.22, 1, 0.36, 1] }}
            />

            {/* Tiny summit flag above final milestone */}
            <g transform="translate(576, 8)">
              <line x1={0} y1={0} x2={0} y2={20} stroke="#44572C" strokeWidth={1.6} strokeLinecap="round" />
              <path
                d="M0 1l12 4.2L0 9.4z"
                fill={summary.allDone ? '#9BAE64' : '#F5B8DA'}
                stroke="#44572C"
                strokeWidth={1.1}
                strokeLinejoin="round"
              />
            </g>
          </svg>

          {/* Interactive Milestone Badges along the curve */}
          {topics.map((topic, idx) => {
            const pos = NODE_POSITIONS[idx];
            const isDone = topic.progress >= 100;
            const isCurrent = summary.current?.idx === idx;
            const isSelected = selectedIdx === idx;
            const dashOffset = ringC * (1 - topic.progress / 100);
            const accentColor = isDone ? '#4C6B25' : isCurrent ? '#8A2B63' : '#4E6334';

            return (
              <div
                key={topic.name}
                className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                style={{ left: `${pos.xPct}%`, top: `${pos.yPct}%` }}
              >
                <motion.button
                  type="button"
                  onClick={() => setSelectedIdx((cur) => (cur === idx ? null : idx))}
                  whileHover={{ y: -3, scale: 1.06 }}
                  whileTap={{ scale: 0.96 }}
                  aria-expanded={isSelected}
                  aria-label={`${topic.name}: ${topic.progress}% ${isDone ? 'completed' : isCurrent ? 'current milestone' : 'in progress'}. Click to update.`}
                  className="relative w-[56px] h-[56px] rounded-full border-0 bg-transparent p-0 flex items-center justify-center cursor-pointer"
                >
                  {/* Soft pulsing aura on current milestone */}
                  {isCurrent && (
                    <span
                      aria-hidden="true"
                      className="roadmap-node-aura pointer-events-none absolute -inset-[5px] rounded-full"
                      style={{
                        background: 'radial-gradient(circle, rgba(245,184,218,0.68) 0%, rgba(155,174,100,0.22) 70%, transparent 100%)',
                      }}
                    />
                  )}

                  {/* Sparkle accent on completed milestones */}
                  {isDone && (
                    <span
                      aria-hidden="true"
                      className="roadmap-sparkle pointer-events-none absolute -top-1 -right-1 text-[13px] text-[#E6B84C]"
                    >
                      ✦
                    </span>
                  )}

                  <svg width={56} height={56} viewBox="0 0 56 56" aria-hidden="true">
                    <circle
                      cx={28}
                      cy={28}
                      r={ringR}
                      fill={
                        isDone
                          ? '#9BAE64'
                          : isSelected
                            ? '#FCE8F2'
                            : isCurrent
                              ? '#FFF5FA'
                              : '#FFFDF8'
                      }
                      stroke={isSelected ? '#8A2B63' : '#DAE4CA'}
                      strokeWidth={isSelected ? 2 : 1.5}
                    />
                    {!isDone && (
                      <circle
                        cx={28}
                        cy={28}
                        r={ringR}
                        fill="none"
                        stroke={isCurrent ? '#DF7AA9' : '#8AA65E'}
                        strokeWidth={4}
                        strokeLinecap="round"
                        strokeDasharray={ringC}
                        strokeDashoffset={dashOffset}
                        transform="rotate(-90 28 28)"
                        style={{
                          transition: 'stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
                        }}
                      />
                    )}
                  </svg>

                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    {isDone ? (
                      <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <TopicIcon name={topic.name} color={accentColor} />
                    )}
                  </span>
                </motion.button>

                <div className="absolute top-[58px] left-1/2 -translate-x-1/2 text-center leading-tight whitespace-nowrap pointer-events-none">
                  <div
                    className="text-[12.5px] font-bold"
                    style={{ color: isCurrent ? '#6B2248' : '#283618' }}
                  >
                    {topic.name}
                  </div>
                  <div
                    className="font-pixel text-[12px] font-medium tabular-nums"
                    style={{ color: isDone ? '#4C6B25' : isCurrent ? '#8A2B63' : '#53683B' }}
                  >
                    {topic.progress}%
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Compact Responsive Grid for narrow mobile screens (< sm) */}
      <div className="relative z-10 grid grid-cols-2 gap-2 sm:hidden">
        {topics.map((topic, idx) => {
          const isDone = topic.progress >= 100;
          const isCurrent = summary.current?.idx === idx;
          const isSelected = selectedIdx === idx;
          return (
            <button
              key={topic.name}
              type="button"
              onClick={() => setSelectedIdx((cur) => (cur === idx ? null : idx))}
              aria-expanded={isSelected}
              className="rounded-[15px] p-2.5 border text-left flex items-center gap-2.5 cursor-pointer transition-colors"
              style={{
                backgroundColor: isDone ? '#EAF2DC' : isSelected ? '#FCE8F2' : '#FFFDF8',
                borderColor: isSelected ? '#DF7AA9' : isCurrent ? '#DF7AA9' : '#C7D6B1',
              }}
            >
              <span
                className="w-[34px] h-[34px] rounded-full shrink-0 flex items-center justify-center"
                style={{
                  backgroundColor: isDone ? '#9BAE64' : isCurrent ? '#FCE8F2' : '#EFF4E6',
                }}
              >
                {isDone ? (
                  <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : (
                  <TopicIcon name={topic.name} color={isCurrent ? '#8A2B63' : '#4E6334'} />
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-bold text-[#283618] truncate">
                  {topic.name}
                </span>
                <span className="block font-pixel text-[12px] text-[#53683B] tabular-nums">
                  {topic.progress}%
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Expandable Milestone Detail Panel */}
      <AnimatePresence>
        {selectedTopic && selectedIdx !== null && (
          <motion.div
            key={`detail-${selectedTopic.name}`}
            initial={{ opacity: 0, height: 0, y: -4 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, height: 0, y: -4 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-10 overflow-hidden"
          >
            <div className="rounded-[16px] bg-[#FFFDF8] border border-[#C3D3AC] p-3.5 space-y-3 shadow-sm">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-serif-editorial m-0 text-[23px] font-bold leading-none text-[#283618]">
                      {selectedTopic.name}
                    </h3>
                    <span
                      className="rounded-[99px] px-2.5 py-[2px] text-[11.5px] font-semibold"
                      style={{
                        backgroundColor:
                          selectedTopic.progress >= 100
                            ? '#EAF2DC'
                            : selectedTopic.progress > 0
                              ? '#FCE8F2'
                              : '#F1EFEA',
                        color:
                          selectedTopic.progress >= 100
                            ? '#436120'
                            : selectedTopic.progress > 0
                              ? '#8A2B63'
                              : '#5A554E',
                      }}
                    >
                      {selectedTopic.progress >= 100
                        ? 'Completed'
                        : selectedTopic.progress > 0
                          ? 'In progress'
                          : 'Upcoming'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedIdx(null)}
                  aria-label="Close milestone details"
                  className="w-7 h-7 rounded-full bg-[#EFF4E6] hover:bg-[#E1EBD2] border-0 text-[#33451D] flex items-center justify-center cursor-pointer"
                >
                  ×
                </button>
              </div>

              {/* Interactive Progress Slider & Quick Actions */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[13px] font-semibold text-[#3C5123]">
                  <label htmlFor={`${uid}-slider`}>Progress</label>
                  <span className="font-pixel text-[15px] text-[#283618] tabular-nums">
                    {selectedTopic.progress}%
                  </span>
                </div>
                <input
                  id={`${uid}-slider`}
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={selectedTopic.progress}
                  onChange={(e) => updateProgress(selectedIdx, Number(e.target.value))}
                  className="w-full accent-[#7C9A51] cursor-pointer"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateProgress(selectedIdx, selectedTopic.progress - 10)}
                      className="rounded-[99px] px-2.5 py-1 text-[12px] font-semibold bg-[#EFF4E6] hover:bg-[#E1EBD2] border border-[#C7D6B1] text-[#283618] cursor-pointer tabular-nums"
                    >
                      −10%
                    </button>
                    <button
                      type="button"
                      onClick={() => updateProgress(selectedIdx, selectedTopic.progress + 10)}
                      className="rounded-[99px] px-2.5 py-1 text-[12px] font-semibold bg-[#EFF4E6] hover:bg-[#E1EBD2] border border-[#C7D6B1] text-[#283618] cursor-pointer tabular-nums"
                    >
                      +10%
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateProgress(selectedIdx, selectedTopic.progress >= 100 ? 75 : 100)
                    }
                    className="rounded-[99px] px-3.5 py-1 text-[12.5px] font-semibold border-0 text-white cursor-pointer transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: selectedTopic.progress >= 100 ? '#8A2B63' : '#5E7A33',
                    }}
                  >
                    {selectedTopic.progress >= 100 ? 'Reopen milestone' : 'Mark complete'}
                  </button>
                </div>
              </div>

              {/* Personal Subtopics / Resource Notes (never fabricated!) */}
              <div className="space-y-1">
                <label
                  htmlFor={`${uid}-notes`}
                  className="block text-[12px] font-semibold text-[#4A5E31]"
                >
                  Your subtopics & resource notes
                </label>
                <textarea
                  id={`${uid}-notes`}
                  rows={2}
                  value={selectedTopic.notes}
                  onChange={(e) => updateNotes(selectedIdx, e.target.value)}
                  placeholder="Add subtopics, links, or study notes you’re working on…"
                  className="w-full rounded-[12px] border border-[#CFDCB9] bg-[#FBFDF7] px-3 py-2 text-[13px] text-[#283618] placeholder:text-[#7D8C68] resize-none focus:outline-none focus:border-[#7C9A51]"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
