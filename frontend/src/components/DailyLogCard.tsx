import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { formatPrettyDateIST, getTodayIST } from '../utils/dateIST';
import { EXPO_EASE } from './motion/MotionPrimitives';

type DayMood = 'calm' | 'focused' | 'tired' | 'happy' | null;

interface DailyLogEntry {
  mood: DayMood;
  sumsSolved: number;
  skills: string[];
  note: string;
}

const STORAGE_KEY = 'ananyas-room-daily-log-v1';

const EMPTY_ENTRY: DailyLogEntry = {
  mood: null,
  sumsSolved: 0,
  skills: [],
  note: '',
};

const MOOD_OPTIONS: readonly { id: Exclude<DayMood, null>; label: string; bg: string; activeBg: string; border: string }[] = [
  { id: 'focused', label: 'Focused', bg: 'rgba(182, 203, 234, 0.35)', activeBg: '#B6CBEA', border: '#8EB2E0' },
  { id: 'happy', label: 'Happy', bg: 'rgba(245, 216, 103, 0.35)', activeBg: '#F5D867', border: '#DFBE42' },
  { id: 'calm', label: 'Calm', bg: 'rgba(155, 174, 100, 0.32)', activeBg: '#CBD9A6', border: '#9BAE64' },
  { id: 'tired', label: 'Tired', bg: 'rgba(245, 184, 218, 0.35)', activeBg: '#F5B8DA', border: '#DF95BF' },
];

function loadLogs(): Record<string, DailyLogEntry> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<DailyLogEntry>>;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, DailyLogEntry> = {};
    for (const [date, entry] of Object.entries(parsed)) {
      if (!entry || typeof entry !== 'object') continue;
      out[date] = {
        mood:
          entry.mood === 'calm' ||
          entry.mood === 'focused' ||
          entry.mood === 'tired' ||
          entry.mood === 'happy'
            ? entry.mood
            : null,
        sumsSolved:
          typeof entry.sumsSolved === 'number' && Number.isFinite(entry.sumsSolved)
            ? Math.max(0, Math.round(entry.sumsSolved))
            : 0,
        skills: Array.isArray(entry.skills)
          ? entry.skills.filter((s): s is string => typeof s === 'string')
          : [],
        note: typeof entry.note === 'string' ? entry.note : '',
      };
    }
    return out;
  } catch {
    return {};
  }
}

interface DailyLogCardProps {
  activeDate?: string;
}

export function DailyLogCard({ activeDate }: DailyLogCardProps) {
  const [logs, setLogs] = useState<Record<string, DailyLogEntry>>(loadLogs);
  const [skillInput, setSkillInput] = useState('');

  const todayIST = getTodayIST();
  const targetDate = activeDate ?? todayIST;
  const isEditingPast = targetDate !== todayIST;
  const entry = logs[targetDate] ?? EMPTY_ENTRY;

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(logs));
    } catch {
      // Ignore storage errors
    }
  }, [logs]);

  const patchEntry = (updater: (cur: DailyLogEntry) => DailyLogEntry) => {
    setLogs((prev) => ({
      ...prev,
      [targetDate]: updater(prev[targetDate] ?? EMPTY_ENTRY),
    }));
  };

  const handleAddSkill = (e: FormEvent) => {
    e.preventDefault();
    const clean = skillInput.trim();
    if (!clean) return;
    patchEntry((cur) =>
      cur.skills.some((s) => s.toLowerCase() === clean.toLowerCase())
        ? cur
        : { ...cur, skills: [...cur.skills, clean] },
    );
    setSkillInput('');
  };

  return (
    <motion.section
      className="room-tonight-card room-card font-soft h-full justify-between"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay: 0.18, ease: EXPO_EASE }}
      aria-label="Daily log for sums solved, skills learned, mood, and note"
    >
      <div className="space-y-3.5">
        {/* Header */}
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-serif-editorial m-0 text-[26px] font-bold leading-[1.15] text-[#1D1519]">
              {isEditingPast ? `${formatPrettyDateIST(targetDate)} log` : 'Daily log'}
            </h2>
            <p className="m-0 mt-0.5 text-[12.5px] font-medium text-[#5A424F]">
              Mood, sums solved, skills learned &amp; a quick note.
            </p>
          </div>
          <span className="font-pixel text-[12px] rounded-full px-2.5 py-1 bg-white/65 border border-white/85 text-[#5B2140] whitespace-nowrap">
            {isEditingPast ? targetDate.slice(5) : 'Today'}
          </span>
        </div>

        {/* Mood Selector */}
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Day mood">
          {MOOD_OPTIONS.map((m) => {
            const selected = entry.mood === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={selected}
                onClick={() =>
                  patchEntry((cur) => ({ ...cur, mood: cur.mood === m.id ? null : m.id }))
                }
                className="rounded-full px-3 py-1 text-[12px] font-bold border cursor-pointer transition-colors"
                style={{
                  backgroundColor: selected ? m.activeBg : m.bg,
                  borderColor: selected ? m.border : 'rgba(255,255,255,0.85)',
                  color: '#22151C',
                }}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Sums Solved Counter */}
        <div className="rounded-[14px] bg-white/55 border border-white/80 px-3.5 py-2.5 flex items-center justify-between gap-3">
          <div>
            <span className="block text-[13px] font-bold text-[#1D1519]">Sums solved</span>
            <span className="block text-[11.5px] text-[#5C4552]">DSA / coding practice</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                patchEntry((cur) => ({ ...cur, sumsSolved: Math.max(0, cur.sumsSolved - 1) }))
              }
              aria-label="Decrease sums solved"
              className="w-7 h-7 rounded-full bg-white/80 hover:bg-white border border-white/95 font-bold text-[#141414] flex items-center justify-center cursor-pointer"
            >
              −
            </button>
            <span className="font-pixel text-[22px] font-bold text-[#141414] min-w-[28px] text-center tabular-nums">
              {entry.sumsSolved}
            </span>
            <button
              type="button"
              onClick={() => patchEntry((cur) => ({ ...cur, sumsSolved: cur.sumsSolved + 1 }))}
              aria-label="Increase sums solved"
              className="w-7 h-7 rounded-full bg-[#141414] hover:bg-[#8A2B63] border-0 font-bold text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              +
            </button>
          </div>
        </div>

        {/* Skills Learned Tags */}
        <div className="space-y-1.5">
          <form onSubmit={handleAddSkill} className="flex gap-1.5">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              maxLength={40}
              placeholder="Skill learned (e.g. SQL joins, F chord)"
              aria-label="Add skill learned"
              className="flex-1 min-w-0 rounded-full bg-white/70 border border-white/90 px-3 py-1.5 text-[12.5px] font-medium text-[#1D1519] placeholder:text-[#6E5663]/75 focus:outline-none focus:border-[#8A2B63]"
            />
            <button
              type="submit"
              className="rounded-full bg-[#141414] hover:bg-[#8A2B63] text-white border-0 px-3 py-1.5 text-[12px] font-bold cursor-pointer transition-colors shrink-0"
            >
              Add
            </button>
          </form>

          {entry.skills.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {entry.skills.map((skill) => (
                <span
                  key={skill}
                  className="inline-flex items-center gap-1 rounded-full bg-[#EAF2FD]/90 border border-[#C5DAF3] px-2.5 py-0.5 text-[11.5px] font-bold text-[#22456D]"
                >
                  <span>{skill}</span>
                  <button
                    type="button"
                    onClick={() =>
                      patchEntry((cur) => ({
                        ...cur,
                        skills: cur.skills.filter((s) => s !== skill),
                      }))
                    }
                    aria-label={`Remove ${skill}`}
                    className="bg-transparent border-0 p-0 text-[#486B94] hover:text-[#8A2B63] cursor-pointer leading-none text-[13px]"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Quick One-Line Daily Note */}
      <textarea
        rows={2}
        value={entry.note}
        onChange={(e) => patchEntry((cur) => ({ ...cur, note: e.target.value }))}
        placeholder="Short note on what went well or what you finished…"
        aria-label="Daily note"
        className="w-full rounded-[14px] bg-white/60 border border-white/85 px-3 py-2 text-[13px] font-medium text-[#1D1519] placeholder:text-[#6E5663]/75 resize-none focus:outline-none focus:border-[#8A2B63]"
      />
    </motion.section>
  );
}
