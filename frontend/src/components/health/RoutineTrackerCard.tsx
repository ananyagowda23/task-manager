import { useState, type CSSProperties, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  HEALTH_ICON_OPTIONS,
  type HealthIconId,
  type HealthRoutineCompletion,
  type HealthRoutineDraft,
  type HealthRoutineItem,
  type RoutineSection,
} from '../../types/health';
import { formatPrettyDateIST } from '../../utils/dateIST';
import { HealthIcon } from './HealthIcon';

const SPARK_OFFSETS = [
  { sx: '-15px', sy: '-13px', color: '#F5B8DA', size: 7 },
  { sx: '15px', sy: '-12px', color: '#F5D867', size: 6 },
  { sx: '-16px', sy: '9px', color: '#9BAE64', size: 5.5 },
  { sx: '16px', sy: '10px', color: '#B6CBEA', size: 6 },
  { sx: '0px', sy: '-18px', color: '#E07AB5', size: 6.5 },
] as const;

interface RoutineTrackerCardProps {
  section: RoutineSection;
  title: string;
  subtitle: string;
  accentBg: string;
  accentBorder: string;
  accentColor: string;
  checkColor: string;
  items: HealthRoutineItem[];
  completionMap: Map<string, HealthRoutineCompletion>;
  allCompletions: HealthRoutineCompletion[];
  availableDates: string[];
  todayIST: string;
  onToggle: (id: string, dateStr?: string) => void;
  onAdd: (draft: HealthRoutineDraft) => void;
  onUpdate: (id: string, draft: Omit<HealthRoutineDraft, 'section'>) => void;
  onDelete: (id: string) => void;
  onReorder: (section: RoutineSection, fromId: string, toId: string) => void;
}

function formatISTTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function RoutineTrackerCard({
  section,
  title,
  subtitle,
  accentBg,
  accentBorder,
  accentColor,
  checkColor,
  items,
  completionMap,
  allCompletions,
  availableDates,
  todayIST,
  onToggle,
  onAdd,
  onUpdate,
  onDelete,
  onReorder,
}: RoutineTrackerCardProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<HealthRoutineItem | null>(null);
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [icon, setIcon] = useState<HealthIconId>(
    section.startsWith('skincare') ? 'serum' : 'heart',
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [historyDate, setHistoryDate] = useState(todayIST);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [sparkMap, setSparkMap] = useState<Record<string, number>>({});

  const isSkincare = section.startsWith('skincare');
  const doneCount = items.filter((i) => completionMap.has(i.id)).length;
  const totalCount = items.length;
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const allDone = totalCount > 0 && doneCount === totalCount;

  const historyItems = allCompletions.filter(
    (c) => c.section === section && c.completedDate === historyDate,
  );

  const openAdd = () => {
    setEditing(null);
    setName('');
    setNotes('');
    setIcon(isSkincare ? 'serum' : 'heart');
    setModalOpen(true);
  };

  const openEdit = (item: HealthRoutineItem) => {
    setEditing(item);
    setName(item.title);
    setNotes(item.notes ?? '');
    setIcon(item.icon);
    setModalOpen(true);
  };

  const handleToggleItem = (item: HealthRoutineItem) => {
    const wasDone = completionMap.has(item.id);
    if (!wasDone) {
      const key = Date.now();
      setSparkMap((prev) => ({ ...prev, [item.id]: key }));
      window.setTimeout(() => {
        setSparkMap((prev) => {
          if (prev[item.id] !== key) return prev;
          const next = { ...prev };
          delete next[item.id];
          return next;
        });
      }, 600);
    }
    onToggle(item.id, todayIST);
  };

  const handleToggleAll = () => {
    if (allDone) {
      items.forEach((item) => {
        if (completionMap.has(item.id)) onToggle(item.id, todayIST);
      });
    } else {
      items.forEach((item) => {
        if (!completionMap.has(item.id)) onToggle(item.id, todayIST);
      });
    }
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (editing) {
      onUpdate(editing.id, { title: name.trim(), notes: notes.trim() || undefined, icon });
    } else {
      onAdd({ section, title: name.trim(), notes: notes.trim() || undefined, icon });
    }
    setModalOpen(false);
  };

  const moveItem = (index: number, delta: -1 | 1) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= items.length) return;
    onReorder(section, items[index].id, items[targetIdx].id);
  };

  const cardGradient = isSkincare
    ? 'linear-gradient(155deg, #FFFDFB 0%, #FCEBF4 58%, #F8DCEB 100%)'
    : 'linear-gradient(155deg, #FFFDFB 0%, #ECF4FD 58%, #DCE9F9 100%)';

  const barGradient = allDone
    ? 'linear-gradient(90deg, #82A64C 0%, #9BAE64 60%, #6D913B 100%)'
    : isSkincare
      ? 'linear-gradient(90deg, #F5A8D0 0%, #DC6AA2 65%, #9E346E 100%)'
      : 'linear-gradient(90deg, #98CAF0 0%, #5B96D4 65%, #3468A3 100%)';

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden room-card flex-1 rounded-[24px] border-[1.8px] p-5 font-soft flex flex-col gap-3.5"
      style={{
        background: cardGradient,
        borderColor: accentBorder,
        boxShadow: isSkincare
          ? '0 6px 20px rgba(190, 98, 146, 0.13)'
          : '0 6px 20px rgba(72, 118, 172, 0.13)',
      }}
      aria-label={title}
    >
      {/* Subtle twinkling corner sparkles */}
      <svg
        aria-hidden="true"
        width={54}
        height={40}
        viewBox="0 0 54 40"
        className="pointer-events-none absolute top-2 right-2 opacity-75"
      >
        <path
          d="M36 6l1.4 4L41.4 11.4 37.4 12.8 36 16.8l-1.4-4-4-1.4 4-1.4L36 6z"
          fill={isSkincare ? '#F5D867' : '#F5B8DA'}
          className="roadmap-sparkle"
        />
        <circle cx={46} cy={24} r={2} fill={checkColor} opacity={0.65} />
      </svg>

      {/* Bold Header */}
      <div className="relative z-10 flex flex-wrap items-start justify-between gap-2.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-serif-editorial m-0 text-[30px] font-bold leading-none text-[#241820]">
              {title}
            </h2>
            <span
              className="rounded-[99px] bg-[#FFFFFF] border-[1.6px] px-2.5 py-[2px] font-pixel text-[14px] font-bold tabular-nums shadow-xs"
              style={{ borderColor: accentBorder, color: accentColor }}
            >
              {allDone ? '★ 100%' : `${doneCount}/${totalCount} · ${pct}%`}
            </span>
          </div>
          <p className="m-0 mt-1 text-[14px] font-semibold text-[#5C4652]">{subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {items.length > 0 && (
            <button
              type="button"
              onClick={handleToggleAll}
              className="rounded-[99px] border-[1.5px] bg-[#FFFFFF] hover:bg-[#FFF6FA] px-3 py-1 text-[12.5px] font-bold cursor-pointer transition-colors"
              style={{ borderColor: accentBorder, color: accentColor }}
            >
              {allDone ? 'Undo all' : 'Mark all'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            aria-pressed={showHistory}
            className="rounded-[99px] border-[1.5px] px-3 py-1 text-[12.5px] font-bold cursor-pointer transition-colors"
            style={{
              backgroundColor: showHistory ? '#E3EEF9' : '#FFFFFF',
              borderColor: showHistory ? '#8BB2DC' : accentBorder,
              color: '#31232B',
            }}
          >
            History
          </button>
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.96 }}
            onClick={openAdd}
            className="rounded-[99px] bg-[#141414] hover:bg-[#8A2B63] text-white border-0 px-3.5 py-1 text-[12.5px] font-bold cursor-pointer transition-colors shadow-xs"
          >
            + Add
          </motion.button>
        </div>
      </div>

      {/* Bold Animated Progress Bar with stripes & gliding sheen */}
      <div className="relative z-10 space-y-1">
        <div
          className="relative h-[14px] rounded-[99px] bg-[#FFFFFF] border-[1.6px] overflow-hidden"
          style={{
            borderColor: accentBorder,
            boxShadow: 'inset 0 1px 3px rgba(60, 40, 56, 0.09)',
          }}
        >
          <motion.div
            className="relative h-full rounded-[99px] overflow-hidden flex items-center justify-end pr-0.5"
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            style={{ background: barGradient }}
          >
            {pct > 0 && (
              <>
                <span aria-hidden="true" className="health-progress-stripes absolute inset-0 pointer-events-none" />
                <span aria-hidden="true" className="health-progress-shine absolute inset-y-0 w-[38%] pointer-events-none" />
                <span aria-hidden="true" className="relative z-10 w-[7px] h-[7px] rounded-full bg-white shadow-xs shrink-0" />
              </>
            )}
          </motion.div>
        </div>
      </div>

      {/* Optional History Drawer */}
      <AnimatePresence>
        {showHistory && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="relative z-10 overflow-hidden"
          >
            <div className="rounded-[16px] bg-[#FFFFFF] border-[1.6px] border-dashed border-[#DF9EC0] p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[13px] font-bold text-[#3B2A32]">
                  Completed history (IST)
                </span>
                <select
                  aria-label={`History date for ${title}`}
                  value={historyDate}
                  onChange={(e) => setHistoryDate(e.target.value)}
                  className="text-[13px] font-semibold rounded-[10px] border border-[#DFC9D5] bg-white px-2.5 py-1"
                >
                  {availableDates.map((d) => (
                    <option key={d} value={d}>
                      {formatPrettyDateIST(d)} ({d})
                    </option>
                  ))}
                </select>
              </div>
              {historyItems.length === 0 ? (
                <p className="m-0 text-[13px] text-[#6E5963]">
                  No steps recorded on {formatPrettyDateIST(historyDate)}.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5">
                  {historyItems.map((rec) => (
                    <span
                      key={rec.id}
                      className="rounded-[99px] bg-[#FCE8F2] border border-[#EAC0D6] px-2.5 py-0.5 text-[12.5px] font-semibold text-[#5A2140]"
                    >
                      ✓ {rec.titleSnapshot} ({formatISTTime(rec.completedAt)})
                    </span>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bold Interactive Routine Steps */}
      {items.length === 0 ? (
        <div
          className="relative z-10 rounded-[16px] bg-[#FFFFFF]/85 border-[1.6px] border-dashed p-5 text-center text-[14.5px] font-semibold text-[#645059]"
          style={{ borderColor: accentBorder }}
        >
          No steps yet — click <strong>+ Add</strong> to customize your routine.
        </div>
      ) : (
        <div className="relative z-10 space-y-2 flex-1">
          {items.map((item, idx) => {
            const rec = completionMap.get(item.id);
            const isDone = Boolean(rec);
            const isConfirming = confirmDeleteId === item.id;
            const isOver = dragOverId === item.id && dragId !== item.id;
            const sparkKey = sparkMap[item.id];

            return (
              <div
                key={item.id}
                draggable
                onDragStart={(e) => {
                  setDragId(item.id);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', item.id);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  if (dragOverId !== item.id) setDragOverId(item.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === item.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const src = dragId || e.dataTransfer.getData('text/plain');
                  if (src && src !== item.id) onReorder(section, src, item.id);
                  setDragId(null);
                  setDragOverId(null);
                }}
                onDragEnd={() => {
                  setDragId(null);
                  setDragOverId(null);
                }}
                className="habit-row-card group flex items-center gap-2.5 rounded-[16px] border-[1.6px] px-3.5 py-2.5"
                style={{
                  backgroundColor: isDone
                    ? isSkincare
                      ? '#FCE6F2'
                      : '#E3EFFC'
                    : '#FFFFFF',
                  borderColor: isOver ? '#8A2B63' : isDone ? checkColor : accentBorder,
                  borderStyle: isOver ? 'dashed' : 'solid',
                  opacity: dragId === item.id ? 0.5 : 1,
                }}
              >
                <button
                  type="button"
                  onClick={() => handleToggleItem(item)}
                  aria-pressed={isDone}
                  aria-label={`${isDone ? 'Undo' : 'Complete'} ${item.title}`}
                  className="flex-1 min-w-0 flex items-center gap-3 bg-transparent border-0 p-0 text-left cursor-pointer"
                >
                  {/* Animated rounded checkbox + 5-dot sparkle burst */}
                  <span className="relative w-[24px] h-[24px] shrink-0 flex items-center justify-center">
                    {sparkKey &&
                      SPARK_OFFSETS.map((sp, spIdx) => (
                        <span
                          key={`${sparkKey}-${spIdx}`}
                          aria-hidden="true"
                          className="habit-spark"
                          style={
                            {
                              width: sp.size,
                              height: sp.size,
                              borderRadius: '99px',
                              backgroundColor: sp.color,
                              '--sx': sp.sx,
                              '--sy': sp.sy,
                            } as CSSProperties
                          }
                        />
                      ))}
                    <motion.span
                      initial={false}
                      animate={
                        isDone
                          ? { scale: [0.76, 1.2, 1], backgroundColor: checkColor }
                          : { scale: 1, backgroundColor: '#FFFFFF' }
                      }
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="w-[24px] h-[24px] rounded-[8px] flex items-center justify-center border-[2px]"
                      style={{ borderColor: isDone ? checkColor : accentBorder }}
                    >
                      <svg width={14} height={14} viewBox="0 0 14 14" fill="none" aria-hidden="true">
                        <motion.path
                          d="M2.8 7.3L5.6 10.1L11.2 4.1"
                          stroke="#FFFFFF"
                          strokeWidth={2.4}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          initial={false}
                          animate={{ pathLength: isDone ? 1 : 0, opacity: isDone ? 1 : 0 }}
                          transition={{ duration: 0.24, ease: 'easeOut' }}
                        />
                      </svg>
                    </motion.span>
                  </span>

                  {/* Crisp rounded icon tile */}
                  <span
                    className="w-[34px] h-[34px] rounded-[11px] shrink-0 flex items-center justify-center border"
                    style={{
                      backgroundColor: isDone ? 'rgba(255,255,255,0.82)' : accentBg,
                      borderColor: `${accentBorder}AA`,
                      color: accentColor,
                    }}
                  >
                    <HealthIcon id={item.icon} size={17} color={accentColor} />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span
                      className="block text-[15.5px] font-bold leading-snug truncate transition-colors"
                      style={{
                        color: isDone ? '#66505B' : '#22181E',
                        textDecoration: isDone ? 'line-through' : 'none',
                        textDecorationColor: isDone ? `${accentColor}88` : undefined,
                      }}
                    >
                      {item.title}
                    </span>
                    {(rec || item.notes) && (
                      <span className="block text-[12.5px] font-semibold text-[#765B69] truncate">
                        {rec ? `Done at ${formatISTTime(rec.completedAt)}` : item.notes}
                      </span>
                    )}
                  </span>
                </button>

                {isConfirming ? (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(item.id);
                        setConfirmDeleteId(null);
                      }}
                      className="rounded-[99px] bg-[#8A2B63] text-white border-0 px-2.5 py-1 text-[12px] font-bold cursor-pointer"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-[99px] bg-white border border-[#DFC9D5] px-2.5 py-1 text-[12px] font-bold cursor-pointer"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 shrink-0 opacity-85 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                    <button
                      type="button"
                      onClick={() => moveItem(idx, -1)}
                      disabled={idx === 0}
                      aria-label={`Move ${item.title} up`}
                      className="w-7 h-7 rounded-full bg-white hover:bg-[#F7EDF2] border border-[#E6D3DC] text-[11px] font-bold disabled:opacity-30 cursor-pointer"
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      onClick={() => moveItem(idx, 1)}
                      disabled={idx === items.length - 1}
                      aria-label={`Move ${item.title} down`}
                      className="w-7 h-7 rounded-full bg-white hover:bg-[#F7EDF2] border border-[#E6D3DC] text-[11px] font-bold disabled:opacity-30 cursor-pointer"
                    >
                      ▼
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      aria-label={`Edit ${item.title}`}
                      className="w-7 h-7 rounded-full bg-white hover:bg-[#F7EDF2] border border-[#E6D3DC] text-[12px] font-bold cursor-pointer"
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="w-7 h-7 rounded-full bg-white hover:bg-[#FCE8F2] border border-[#E6D3DC] text-[14px] font-bold text-[#8A2B63] cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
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
            aria-label={editing ? 'Edit routine step' : 'Add routine step'}
          >
            <motion.form
              onSubmit={handleSave}
              onClick={(e) => e.stopPropagation()}
              initial={{ scale: 0.95, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.96, y: 8, opacity: 0 }}
              className="w-full max-w-[420px] rounded-[24px] bg-[#FFFDF8] border-2 border-[#E5A9C9] p-5 space-y-4 shadow-xl"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h4 className="font-serif-editorial m-0 text-[28px] font-bold leading-none text-[#2B1F25]">
                    {editing ? 'Edit step' : 'Add step'}
                  </h4>
                  <p className="m-0 mt-1 text-[13.5px] font-semibold text-[#8A2B63]">{title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-full bg-[#141414] text-white border-0 font-bold cursor-pointer"
                >
                  ×
                </button>
              </div>

              <div className="space-y-1">
                <label className="block text-[13.5px] font-bold">Step name</label>
                <input
                  type="text"
                  required
                  autoFocus
                  maxLength={50}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Eye cream"
                  className="w-full rounded-[12px] border-[1.6px] border-[#DCBCCB] bg-white px-3.5 py-2 text-[15px] font-semibold focus:outline-none focus:border-[#8A2B63]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[13.5px] font-bold">
                  Note <span className="font-medium opacity-65">(optional)</span>
                </label>
                <input
                  type="text"
                  maxLength={90}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Wait 1 minute before moisturizer"
                  className="w-full rounded-[12px] border-[1.6px] border-[#DCBCCB] bg-white px-3.5 py-2 text-[14px] font-semibold focus:outline-none focus:border-[#8A2B63]"
                />
              </div>

              <div className="space-y-1.5">
                <span className="block text-[13.5px] font-bold">Icon</span>
                <div className="flex flex-wrap gap-1.5">
                  {HEALTH_ICON_OPTIONS.map((opt) => {
                    const selected = icon === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setIcon(opt.id)}
                        title={opt.label}
                        aria-label={opt.label}
                        aria-pressed={selected}
                        className="w-9 h-9 rounded-[11px] border-[1.6px] flex items-center justify-center cursor-pointer"
                        style={{
                          backgroundColor: selected ? accentBg : '#FFFFFF',
                          borderColor: selected ? checkColor : '#E5D3DC',
                        }}
                      >
                        <HealthIcon id={opt.id} size={17} color={selected ? accentColor : '#635059'} />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-[99px] bg-[#F6EEF2] border-0 px-4 py-2 text-[13.5px] font-bold text-[#3C2B33] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-[99px] bg-[#141414] text-white border-0 px-5 py-2 text-[13.5px] font-bold cursor-pointer"
                >
                  {editing ? 'Save' : 'Add step'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
