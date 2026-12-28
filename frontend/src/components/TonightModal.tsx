import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { EXPO_EASE } from './motion/MotionPrimitives';
import type { EveningTaskDraft } from '../hooks/useRoutines';
import {
  TONIGHT_PILL_COLORS,
  WEEKDAY_LABELS,
  type EveningTask,
  type Weekday,
} from '../types/routines';

interface TonightModalProps {
  open: boolean;
  editingTask: EveningTask | null;
  onClose: () => void;
  onSave: (draft: EveningTaskDraft) => void;
  onDelete?: (id: string) => void;
}

const ALL_DAYS: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

export function TonightModal({
  open,
  editingTask,
  onClose,
  onSave,
  onDelete,
}: TonightModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scheduledTime, setScheduledTime] = useState('21:30');
  const [color, setColor] = useState<string>(TONIGHT_PILL_COLORS[0]);
  const [reminderEnabled, setReminderEnabled] = useState(true);
  const [isDaily, setIsDaily] = useState(true);
  const [repeatDays, setRepeatDays] = useState<Weekday[]>(ALL_DAYS);
  const [isActive, setIsActive] = useState(true);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setConfirmDelete(false);
    if (editingTask) {
      setTitle(editingTask.title);
      setDescription(editingTask.description ?? '');
      setScheduledTime(editingTask.scheduledTime);
      setColor(editingTask.color);
      setReminderEnabled(editingTask.reminderEnabled);
      const daily =
        editingTask.repeatDays.length === 0 || editingTask.repeatDays.length === 7;
      setIsDaily(daily);
      setRepeatDays(daily ? ALL_DAYS : editingTask.repeatDays);
      setIsActive(editingTask.isActive);
    } else {
      setTitle('');
      setDescription('');
      setScheduledTime('21:00');
      setColor(TONIGHT_PILL_COLORS[0]);
      setReminderEnabled(true);
      setIsDaily(true);
      setRepeatDays(ALL_DAYS);
      setIsActive(true);
    }
  }, [editingTask, open]);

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
      scheduledTime,
      color,
      reminderEnabled,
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
          aria-label={editingTask ? 'Edit evening task' : 'Add evening task'}
        >
          <motion.form
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.28, ease: EXPO_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] max-h-[88vh] overflow-y-auto rounded-[24px] bg-[#FBF5E6] border-2 border-[#141414] p-5 text-[#141414] space-y-4"
            style={{ boxShadow: '0 14px 36px rgba(20, 20, 20, 0.18)' }}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="m-0 text-[20px] font-semibold">
                  {editingTask ? 'Edit evening task' : 'Add to Tonight'}
                </h2>
                <p className="font-hand text-[17px] m-0 text-[#8a2b63]">
                  scheduled in IST (Asia/Kolkata)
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
              <label htmlFor="tonight-title" className="block text-[13px] font-semibold">
                Task name
              </label>
              <input
                id="tonight-title"
                type="text"
                required
                autoFocus
                maxLength={60}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. herbal tea"
                className="w-full rounded-[12px] border-2 border-[#141414]/25 bg-white px-3 py-2 text-[15px] focus:outline-none focus:border-[#8a2b63]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="tonight-time" className="block text-[13px] font-semibold">
                  Scheduled time (IST)
                </label>
                <input
                  id="tonight-time"
                  type="time"
                  required
                  value={scheduledTime}
                  onChange={(e) => setScheduledTime(e.target.value)}
                  className="w-full rounded-[12px] border-2 border-[#141414]/25 bg-white px-3 py-2 text-[14px] focus:outline-none focus:border-[#8a2b63]"
                />
              </div>

              <div className="space-y-1">
                <span className="block text-[13px] font-semibold">Card colour</span>
                <div className="flex items-center gap-2 h-[40px]">
                  {TONIGHT_PILL_COLORS.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => setColor(swatch)}
                      aria-label={`Select colour ${swatch}`}
                      aria-pressed={color === swatch}
                      className="w-8 h-8 rounded-full border-2 transition-transform hover:scale-105"
                      style={{
                        backgroundColor: swatch,
                        borderColor: color === swatch ? '#141414' : 'transparent',
                      }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="tonight-desc" className="block text-[13px] font-semibold">
                Description <span className="font-normal opacity-60">(optional)</span>
              </label>
              <input
                id="tonight-desc"
                type="text"
                maxLength={100}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Cozy reminder note"
                className="w-full rounded-[12px] border-2 border-[#141414]/25 bg-white px-3 py-2 text-[14px] focus:outline-none focus:border-[#8a2b63]"
              />
            </div>

            <label className="flex items-center justify-between gap-2 rounded-[12px] bg-white px-3 py-2.5 cursor-pointer select-none">
              <span className="text-[14px] font-medium">Reminder enabled</span>
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabled(e.target.checked)}
                className="accent-[#141414] w-4 h-4"
              />
            </label>

            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold">Repeat days</span>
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

            {editingTask && (
              <label className="flex items-center gap-2 text-[14px] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="accent-[#141414] w-4 h-4"
                />
                <span>Active</span>
              </label>
            )}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-dashed border-[#e07ab5]">
              {editingTask && onDelete ? (
                confirmDelete ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(editingTask.id);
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
                  Drag rows to reorder
                </span>
              )}

              <button
                type="submit"
                className="min-h-[40px] px-5 rounded-[99px] bg-[#141414] text-white border-0 font-medium transition-transform hover:-translate-y-[1px] active:scale-95"
              >
                {editingTask ? 'Save changes' : 'Add task'}
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
