import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type {
  HaircareLog,
  HaircareLogDraft,
  HaircareLogType,
  HaircareSchedule,
} from '../../types/health';
import { WEEKDAY_LABELS, type Weekday } from '../../types/routines';
import {
  addDays,
  formatPrettyDateIST,
  getShortWeekdayLabel,
  getWeekdayForDate,
} from '../../utils/dateIST';

interface HaircareCardProps {
  todayIST: string;
  schedule: HaircareSchedule;
  logs: HaircareLog[];
  insights: { lastWashDate: string | null; nextWashDate: string | null };
  onToggleWashWeekday: (wd: Weekday) => void;
  onSetNextWashDate: (dateStr: string | undefined) => void;
  onAddCustomRoutine: (title: string, notes?: string) => void;
  onRemoveCustomRoutine: (id: string) => void;
  onAddLog: (draft: HaircareLogDraft) => void;
  onUpdateLog: (id: string, draft: HaircareLogDraft) => void;
  onDeleteLog: (id: string) => void;
}

const TYPE_META: Record<HaircareLogType, { label: string; short: string; bg: string; border: string; color: string }> = {
  wash: { label: 'Hair wash', short: 'Wash', bg: '#E5F2FC', border: '#9CC4E6', color: '#215780' },
  oiling: { label: 'Oiling', short: 'Oiling', bg: '#FDF2CE', border: '#E4C466', color: '#825B0D' },
  mask: { label: 'Hair mask', short: 'Mask', bg: '#FCE8F2', border: '#E4ACC9', color: '#8A2B63' },
  nutrition: { label: 'Nutrition', short: 'Food', bg: '#EAF5E2', border: '#A8CC8A', color: '#396120' },
  custom: { label: 'Custom', short: 'Custom', bg: '#F2EEF9', border: '#C9B8E6', color: '#583F8C' },
};

const NUTRITION_QUICK_PICKS = [
  'Amla',
  'Dry fruits',
  'Flax / chia',
  'Almonds',
  'Curry leaves',
  'Protein',
  'Coconut water',
] as const;

export function HaircareCard({
  todayIST,
  schedule,
  logs,
  insights,
  onToggleWashWeekday,
  onSetNextWashDate,
  onAddCustomRoutine,
  onRemoveCustomRoutine,
  onAddLog,
  onUpdateLog,
  onDeleteLog,
}: HaircareCardProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HaircareLog | null>(null);
  const [type, setType] = useState<HaircareLogType>('wash');
  const [title, setTitle] = useState('Hair wash');
  const [date, setDate] = useState(todayIST);
  const [notes, setNotes] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customInput, setCustomInput] = useState('');
  const [sparkDate, setSparkDate] = useState<{ date: string; key: number } | null>(null);

  const pulseDay = (dateStr: string) => {
    const key = Date.now();
    setSparkDate({ date: dateStr, key });
    window.setTimeout(() => {
      setSparkDate((prev) => (prev?.key === key ? null : prev));
    }, 900);
  };

  const openQuickLog = (kind: HaircareLogType, presetTitle?: string) => {
    setEditing(null);
    setType(kind);
    setTitle(presetTitle ?? TYPE_META[kind].label);
    setDate(todayIST);
    setNotes('');
    setModalOpen(true);
  };

  const openEditLog = (log: HaircareLog) => {
    setEditing(log);
    setType(log.type);
    setTitle(log.title);
    setDate(log.date);
    setNotes(log.notes ?? '');
    setModalOpen(true);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const draft: HaircareLogDraft = {
      type,
      title: title.trim(),
      date,
      notes: notes.trim() || undefined,
    };
    if (editing) onUpdateLog(editing.id, draft);
    else {
      onAddLog(draft);
      pulseDay(date);
    }
    setModalOpen(false);
  };

  const handleAddCustomRoutine = (e: FormEvent) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    onAddCustomRoutine(customInput.trim());
    setCustomInput('');
    setShowCustomForm(false);
  };

  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(todayIST, i - 2);
    const wd = getWeekdayForDate(d);
    const planned =
      schedule.washWeekdays.includes(wd) || schedule.nextPlannedWashDate === d;
    const dayLogs = logs.filter((l) => l.date === d);
    return { dateStr: d, label: getShortWeekdayLabel(d), isToday: d === todayIST, planned, dayLogs };
  });

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden room-card rounded-[24px] border-[1.8px] border-[#B6CE93] p-5 font-soft space-y-4"
      style={{
        background: 'linear-gradient(155deg, #FFFDF9 0%, #F0F6E7 58%, #E1EED0 100%)',
        boxShadow: '0 6px 20px rgba(98, 128, 62, 0.13)',
      }}
      aria-label="Haircare tracker"
    >
      {/* Delicate swaying botanical leaf & blossom flourish */}
      <svg
        aria-hidden="true"
        width={76}
        height={56}
        viewBox="0 0 76 56"
        className="pointer-events-none absolute top-1 right-1 opacity-78"
      >
        <g className="roadmap-leaf-sway">
          <path d="M62 34c0-11-7-20-18-22 0 12 7 20 18 22z" fill="#9BAE64" opacity={0.48} />
          <path d="M62 34c5-7 10-13 10-21-7 2-11 10-10 21z" fill="#78964A" opacity={0.48} />
        </g>
        <path
          d="M34 8l1.5 4L39.5 13.5 35.5 15 34 19l-1.5-4-4-1.5 4-1.5L34 8z"
          fill="#F5D867"
          className="roadmap-sparkle"
        />
        <circle cx={49} cy={29} r={2.4} fill="#F5B8DA" opacity={0.8} />
      </svg>

      {/* Zone 1: Bold Header + Compact Quick-Log Pills */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif-editorial m-0 text-[30px] font-bold leading-none text-[#283618]">
            Haircare
          </h2>
          <p className="m-0 mt-1 text-[14px] font-semibold text-[#4B6130]">
            Wash schedule, oiling, masks & hair nutrition
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['wash', 'oiling', 'mask', 'nutrition'] as const).map((kind) => (
            <motion.button
              key={kind}
              type="button"
              whileHover={{ y: -1 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => openQuickLog(kind, kind === 'nutrition' ? '' : undefined)}
              className="rounded-[99px] border-[1.5px] px-3 py-1.5 text-[13px] font-bold cursor-pointer transition-colors shadow-xs"
              style={{
                backgroundColor: '#FFFFFF',
                borderColor: TYPE_META[kind].border,
                color: TYPE_META[kind].color,
              }}
            >
              + {TYPE_META[kind].short}
            </motion.button>
          ))}
        </div>
      </div>

      {/* Zone 2: Clean Balanced 2-Column Core Panel */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {/* Left: Wash Status & Day Picker */}
        <div className="rounded-[18px] bg-[#FFFFFF]/88 border-[1.5px] border-[#C6DAAB] p-4 flex flex-col justify-between gap-3">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-[14px] bg-[#F5F9EE] border border-[#D4E2BF] px-3 py-2">
              <span className="block text-[12px] font-bold text-[#5A703E]">Last wash</span>
              <span className="block mt-0.5 text-[15px] font-bold text-[#243215] truncate">
                {insights.lastWashDate ? formatPrettyDateIST(insights.lastWashDate) : 'Not yet'}
              </span>
            </div>
            <div className="rounded-[14px] bg-[#FCEBF4] border border-[#ECC3D9] px-3 py-2">
              <span className="block text-[12px] font-bold text-[#8A2B63]">Next planned</span>
              <span className="block mt-0.5 text-[15px] font-bold text-[#5B1D3F] truncate">
                {insights.nextWashDate ? formatPrettyDateIST(insights.nextWashDate) : 'Pick days'}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-[12.5px] font-bold text-[#3F5327]">
              Wash days
            </span>
            <div className="flex flex-wrap gap-1.5">
              {WEEKDAY_LABELS.map(({ day, short }) => {
                const active = schedule.washWeekdays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => onToggleWashWeekday(day)}
                    aria-pressed={active}
                    className="rounded-[99px] px-2.5 py-1 text-[12.5px] font-bold border-[1.5px] cursor-pointer transition-colors"
                    style={{
                      backgroundColor: active ? '#B6CBEA' : '#FFFFFF',
                      borderColor: active ? '#638FC4' : '#D5E1C2',
                      color: active ? '#1D3654' : '#43572C',
                    }}
                  >
                    {short}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center justify-between gap-2 text-[12.5px] font-bold text-[#4A6030]">
            <span className="whitespace-nowrap">Override date</span>
            <input
              type="date"
              value={schedule.nextPlannedWashDate ?? ''}
              onChange={(e) => onSetNextWashDate(e.target.value || undefined)}
              className="rounded-[10px] border border-[#CAD8B4] bg-[#FBFDF7] px-2.5 py-1 text-[12.5px] font-semibold text-[#283618]"
            />
          </label>
        </div>

        {/* Right: Weekly Activity Strip + One-Tap Hair Nutrition */}
        <div className="rounded-[18px] bg-[#FFFFFF]/88 border-[1.5px] border-[#C6DAAB] p-4 flex flex-col justify-between gap-3">
          <div className="grid grid-cols-7 gap-1">
            {weekDays.map((day) => {
              const flashing = sparkDate?.date === day.dateStr;
              return (
                <motion.div
                  key={flashing ? `${day.dateStr}-${sparkDate.key}` : day.dateStr}
                  initial={flashing ? { scale: 1.18 } : false}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 18 }}
                  className="relative rounded-[12px] py-2 px-1 text-center border-[1.5px]"
                  style={{
                    backgroundColor: day.isToday ? '#FCE8F2' : '#F8FBF3',
                    borderColor: flashing ? '#9BAE64' : day.isToday ? '#DF92BA' : '#D9E5C7',
                    boxShadow: flashing ? '0 0 0 3px rgba(155, 174, 100, 0.42)' : undefined,
                  }}
                >
                  {flashing && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-2 right-0 text-[12px] text-[#E6B84C] sparkle-fx"
                    >
                      ✦
                    </span>
                  )}
                  <div className="text-[11.5px] font-bold text-[#334420]">
                    {day.isToday ? 'Tod' : day.label.slice(0, 2)}
                  </div>
                  <div className="mt-1 flex items-center justify-center flex-wrap gap-0.5 min-h-[12px]">
                    {day.planned && day.dayLogs.every((l) => l.type !== 'wash') && (
                      <span
                        title="Planned wash day"
                        className="w-2.5 h-2.5 rounded-full border border-dashed border-[#4D7CB0] bg-[#E3F1FA]"
                      />
                    )}
                    {day.dayLogs.map((l) => (
                      <span
                        key={l.id}
                        title={`${l.title} (${TYPE_META[l.type].label})`}
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: TYPE_META[l.type].color }}
                      />
                    ))}
                  </div>
                </motion.div>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12.5px] font-bold text-[#36521E]">
                Hair nutrition today
              </span>
              <button
                type="button"
                onClick={() => setShowCustomForm((v) => !v)}
                className="text-[12px] font-bold text-[#8A2B63] underline bg-transparent border-0 p-0 cursor-pointer"
              >
                {showCustomForm ? 'Close' : '+ Routine'}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {NUTRITION_QUICK_PICKS.map((food) => {
                const loggedToday = logs.some(
                  (l) => l.type === 'nutrition' && l.date === todayIST && l.title === food,
                );
                return (
                  <button
                    key={food}
                    type="button"
                    onClick={() => {
                      if (loggedToday) return;
                      onAddLog({ type: 'nutrition', title: food, date: todayIST });
                      pulseDay(todayIST);
                    }}
                    aria-pressed={loggedToday}
                    className="rounded-[99px] px-2.5 py-1 text-[12.5px] font-bold border-[1.5px] cursor-pointer transition-colors"
                    style={{
                      backgroundColor: loggedToday ? '#88A651' : '#F6FAF0',
                      borderColor: loggedToday ? '#678436' : '#C3D7A7',
                      color: loggedToday ? '#FFFFFF' : '#314A1B',
                    }}
                  >
                    {loggedToday ? `✓ ${food}` : `+ ${food}`}
                  </button>
                );
              })}

              {schedule.customRoutines.map((r) => (
                <span
                  key={r.id}
                  className="inline-flex items-center gap-1 rounded-[99px] bg-[#F2EEF9] border-[1.5px] border-[#C9B8E6] px-2.5 py-1 text-[12.5px] font-bold text-[#523882]"
                >
                  <button
                    type="button"
                    onClick={() => openQuickLog('custom', r.title)}
                    className="bg-transparent border-0 p-0 text-inherit font-inherit cursor-pointer"
                  >
                    + {r.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveCustomRoutine(r.id)}
                    aria-label={`Remove ${r.title}`}
                    className="bg-transparent border-0 p-0 pl-0.5 text-[#7B61AC] cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            <AnimatePresence>
              {showCustomForm && (
                <motion.form
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleAddCustomRoutine}
                  className="overflow-hidden flex gap-1.5 pt-1"
                >
                  <input
                    type="text"
                    maxLength={50}
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    placeholder="e.g. Scalp massage"
                    className="flex-1 min-w-0 rounded-[99px] border border-[#C6DAAB] bg-white px-3 py-1 text-[13px] font-semibold"
                  />
                  <button
                    type="submit"
                    className="rounded-[99px] bg-[#141414] text-white border-0 px-3 py-1 text-[12.5px] font-bold cursor-pointer"
                  >
                    Save
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Zone 3: Neat Haircare History */}
      <div className="relative z-10 space-y-2">
        <div className="flex items-center justify-between">
          <h3 className="m-0 text-[14px] font-bold text-[#334420]">Recent history</h3>
          {logs.length > 0 && (
            <span className="text-[12.5px] font-bold text-[#5C733F] tabular-nums">
              {logs.length} {logs.length === 1 ? 'record' : 'records'}
            </span>
          )}
        </div>

        {logs.length === 0 ? (
          <div className="rounded-[15px] bg-[#FFFFFF]/80 border-[1.5px] border-dashed border-[#C2D6A5] px-4 py-3 text-center text-[13.5px] font-semibold text-[#556B3A]">
            Nothing logged yet — tap a button or food chip above to start.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-[200px] overflow-y-auto pr-1">
            {logs.map((log) => (
              <div
                key={log.id}
                className="flex items-center justify-between gap-2 rounded-[14px] border-[1.5px] border-[#D7E4C4] bg-[#FFFFFF] px-3 py-2"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="rounded-[99px] px-2 py-[1px] text-[11.5px] font-bold"
                      style={{ backgroundColor: TYPE_META[log.type].bg, color: TYPE_META[log.type].color }}
                    >
                      {TYPE_META[log.type].short}
                    </span>
                    <span className="text-[14px] font-bold text-[#243215] truncate">
                      {log.title}
                    </span>
                    <span className="text-[12px] font-semibold text-[#64784B]">
                      · {formatPrettyDateIST(log.date)}
                    </span>
                  </div>
                  {log.notes && (
                    <p className="m-0 mt-0.5 text-[12px] font-medium text-[#5A6D42] truncate">{log.notes}</p>
                  )}
                </div>

                {confirmDeleteId === log.id ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteLog(log.id);
                        setConfirmDeleteId(null);
                      }}
                      className="rounded-[99px] bg-[#8A2B63] text-white border-0 px-2 py-0.5 text-[11.5px] font-bold cursor-pointer"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-[99px] bg-white border border-[#D4E2BF] px-2 py-0.5 text-[11.5px] font-bold cursor-pointer"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditLog(log)}
                      aria-label={`Edit ${log.title}`}
                      className="w-6.5 h-6.5 rounded-full bg-[#F5F9EE] border border-[#D4E2BF] text-[11px] font-bold cursor-pointer"
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(log.id)}
                      aria-label={`Delete ${log.title}`}
                      className="w-6.5 h-6.5 rounded-full bg-[#F5F9EE] border border-[#D4E2BF] text-[13px] font-bold text-[#8A2B63] cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Log Modal */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-[#141414]/45"
            onClick={() => setModalOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label={editing ? 'Edit haircare log' : 'Log haircare session'}
          >
            <motion.form
              onSubmit={handleSubmit}
              onClick={(e) => e.stopPropagation()}
              initial={{ scale: 0.95, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.96, y: 8, opacity: 0 }}
              className="w-full max-w-[420px] rounded-[24px] bg-[#FFFDF8] border-2 border-[#B6CE93] p-5 space-y-3.5 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-serif-editorial m-0 text-[28px] font-bold text-[#283618]">
                  {editing ? 'Edit record' : 'Log haircare'}
                </h4>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-full bg-[#141414] text-white border-0 font-bold cursor-pointer"
                >
                  ×
                </button>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(['wash', 'oiling', 'mask', 'nutrition', 'custom'] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => {
                      setType(k);
                      if (!editing) setTitle(k === 'nutrition' ? '' : TYPE_META[k].label);
                    }}
                    className="rounded-[99px] px-3 py-1 text-[12.5px] font-bold border-[1.5px] cursor-pointer"
                    style={{
                      backgroundColor: type === k ? TYPE_META[k].bg : '#FFFFFF',
                      borderColor: type === k ? TYPE_META[k].border : '#E0E8D4',
                      color: type === k ? TYPE_META[k].color : '#4A5E31',
                    }}
                  >
                    {TYPE_META[k].short}
                  </button>
                ))}
              </div>

              <input
                type="text"
                required
                maxLength={50}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={type === 'nutrition' ? 'e.g. Amla juice or almonds' : 'Session title'}
                className="w-full rounded-[12px] border-[1.6px] border-[#C8DBAE] bg-white px-3.5 py-2 text-[14.5px] font-semibold"
              />
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-[12px] border-[1.6px] border-[#C8DBAE] bg-white px-3.5 py-2 text-[14px] font-semibold"
              />
              <textarea
                rows={2}
                maxLength={160}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional notes (oil used, mask time, how hair felt…)"
                className="w-full rounded-[12px] border-[1.6px] border-[#C8DBAE] bg-white px-3.5 py-2 text-[13.5px] font-semibold resize-none"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-[99px] bg-[#EEF4E5] border-0 px-4 py-2 text-[13px] font-bold text-[#334420] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-[99px] bg-[#141414] text-white border-0 px-5 py-2 text-[13px] font-bold cursor-pointer"
                >
                  {editing ? 'Save' : 'Save record'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
