import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { EXPO_EASE } from './motion/MotionPrimitives';
import type { HabitDraft } from '../hooks/useRoutines';
import {
  HABIT_CATEGORIES,
  HABIT_ICON_OPTIONS,
  WEEKDAY_LABELS,
  type Habit,
  type HabitCategory,
  type HabitIcon,
  type Weekday,
} from '../types/routines';
import { CATEGORY_PALETTES, HabitIconSvg } from './HabitIconBadge';

interface HabitModalProps {
  open: boolean;
  editingHabit: Habit | null;
  onClose: () => void;
  onSave: (draft: HabitDraft) => void;
  onDelete?: (id: string) => void;
}

const ALL_DAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

export function HabitModal({
  open,
  editingHabit,
  onClose,
  onSave,
  onDelete,
}: HabitModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<HabitCategory>('Health');
  const [icon, setIcon] = useState<HabitIcon>('heart');
  const [isDaily, setIsDaily] = useState(true);
  const [repeatDays, setRepeatDays] = useState<Weekday[]>(ALL_DAYS);
  const [isActive, setIsActive] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setConfirmDelete(false);
    if (editingHabit) {
      setTitle(editingHabit.title);
      setDescription(editingHabit.description ?? '');
      setCategory(editingHabit.category);
      setIcon(editingHabit.icon);
      const daily =
        editingHabit.repeatDays.length === 0 || editingHabit.repeatDays.length === 7;
      setIsDaily(daily);
      setRepeatDays(daily ? ALL_DAYS : editingHabit.repeatDays);
      setIsActive(editingHabit.isActive);
    } else {
      setTitle('');
      setDescription('');
      setCategory('Health');
      setIcon('heart');
      setIsDaily(true);
      setRepeatDays(ALL_DAYS);
      setIsActive(true);
    }
  }, [editingHabit, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, open]);

  const toggleDay = (day: Weekday) => {
    setRepeatDays((prev) => {
      const exists = prev.includes(day);
      const next = exists ? prev.filter((d) => d !== day) : [...prev, day];
      return next.length > 0 ? next : [day];
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      description: description.trim() || undefined,
      category,
      icon,
      repeatDays: isDaily ? ALL_DAYS : repeatDays,
      isActive,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141414]/45"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={editingHabit ? 'Edit habit' : 'Add little thing'}
        >
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.28, ease: EXPO_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="font-soft w-full max-w-[440px] max-h-[88vh] overflow-y-auto rounded-[24px] bg-[#FFFDF8] border-2 border-[#E5A9C9] p-5 text-[#251C21] space-y-4"
            style={{ boxShadow: '0 18px 42px rgba(102, 54, 78, 0.18)' }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-serif-editorial m-0 text-[28px] font-bold leading-none text-[#2B1F25]">
                  {editingHabit ? 'Edit little thing' : 'New little thing'}
                </h2>
                <p className="m-0 mt-1 text-[13px] font-medium text-[#8A2B63]">
                  gentle habits at your own pace
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="w-8 h-8 rounded-full bg-[#141414] text-white border-0 flex items-center justify-center shrink-0"
              >
                ×
              </button>
            </div>

            <div className="space-y-1">
              <label htmlFor="habit-title" className="block text-[13px] font-semibold">
                Task name
              </label>
              <input
                id="habit-title"
                type="text"
                required
                autoFocus
                maxLength={60}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Evening tea"
                className="w-full rounded-[12px] border-2 border-[#141414]/25 bg-white px-3 py-2 text-[15px] focus:outline-none focus:border-[#8a2b63]"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="habit-desc" className="block text-[13px] font-semibold">
                Description <span className="font-normal opacity-60">(optional)</span>
              </label>
              <input
                id="habit-desc"
                type="text"
                maxLength={120}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short gentle note"
                className="w-full rounded-[12px] border-2 border-[#141414]/25 bg-white px-3 py-2 text-[14px] focus:outline-none focus:border-[#8a2b63]"
              />
            </div>

            <div className="space-y-1.5">
              <span className="block text-[13px] font-semibold">Category</span>
              <div className="flex flex-wrap gap-1.5">
                {HABIT_CATEGORIES.map((cat) => {
                  const pal = CATEGORY_PALETTES[cat];
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className="text-[13px] px-3 py-1 rounded-[99px] border transition-colors cursor-pointer"
                      style={{
                        background: active ? pal.doneBg : '#fff',
                        borderColor: active ? pal.checkBg : '#E9DCE2',
                        color: active ? pal.accent : '#3B2D34',
                        fontWeight: active ? 600 : 500,
                      }}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[13px] font-semibold">Icon</span>
              <div className="flex flex-wrap gap-1.5">
                {HABIT_ICON_OPTIONS.map((opt) => {
                  const pal = CATEGORY_PALETTES[category];
                  const selected = icon === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setIcon(opt.id)}
                      aria-label={opt.label}
                      title={opt.label}
                      aria-pressed={selected}
                      className="w-9 h-9 rounded-[11px] border flex items-center justify-center transition-transform hover:-translate-y-[1px] cursor-pointer"
                      style={{
                        background: selected ? pal.iconBg : '#fff',
                        borderColor: selected ? pal.checkBg : 'rgba(20,20,20,0.14)',
                        boxShadow: selected ? `0 0 0 2px ${pal.checkBg}33` : undefined,
                      }}
                    >
                      <HabitIconSvg
                        icon={opt.id}
                        size={17}
                        color={selected ? pal.accent : '#5B4952'}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold">Repeat schedule</span>
                <button
                  type="button"
                  onClick={() => setIsDaily((prev) => !prev)}
                  className="text-[12px] px-2.5 py-1 rounded-[99px] border-0"
                  style={{
                    background: isDaily ? '#9BAE64' : '#fff',
                    color: '#141414',
                  }}
                >
                  {isDaily ? 'Daily ✓' : 'Selected days'}
                </button>
              </div>
              {!isDaily && (
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAY_LABELS.map(({ day, short }) => {
                    const selected = repeatDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        aria-pressed={selected}
                        className="text-[12px] px-2.5 py-1 rounded-[10px] border-0"
                        style={{
                          background: selected ? '#B6CBEA' : '#fff',
                          color: '#141414',
                          fontWeight: selected ? 600 : 400,
                        }}
                      >
                        {short}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {editingHabit && (
              <label className="flex items-center gap-2 text-[14px] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="accent-[#141414] w-4 h-4"
                />
                <span>Active (paused habits don’t count toward percentages)</span>
              </label>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-dashed border-[#e07ab5]">
              {editingHabit && onDelete ? (
                confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(editingHabit.id);
                        onClose();
                      }}
                      className="text-[13px] px-3 py-1.5 rounded-[99px] bg-[#8a2b63] text-white border-0"
                    >
                      Confirm delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="text-[13px] bg-transparent border-0 underline"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="text-[13px] bg-transparent border-0 text-[#8a2b63] underline underline-offset-2"
                  >
                    Delete
                  </button>
                )
              ) : (
                <span className="text-[12px] text-[#141414]/60">
                  History stays safe on edits
                </span>
              )}

              <button
                type="submit"
                className="min-h-[40px] px-5 rounded-[99px] bg-[#141414] text-white border-0 font-medium transition-transform hover:-translate-y-[1px] active:scale-95"
              >
                {editingHabit ? 'Save changes' : 'Add habit'}
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
