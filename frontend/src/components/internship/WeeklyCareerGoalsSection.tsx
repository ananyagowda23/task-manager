import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { WEEKLY_GOAL_TEMPLATES } from '../../data/internshipSeed';
import type { WeeklyCareerGoal } from '../../types/internship';

interface WeeklyCareerGoalsSectionProps {
  goals: WeeklyCareerGoal[];
  onAddGoal: (input: { title: string; target: number; unit?: string }) => void;
  onAdjustGoal: (id: string, delta: number) => void;
  onRemoveGoal: (id: string) => void;
}

export function WeeklyCareerGoalsSection({
  goals,
  onAddGoal,
  onAdjustGoal,
  onRemoveGoal,
}: WeeklyCareerGoalsSectionProps) {
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState('5');
  const [unit, setUnit] = useState('');

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onAddGoal({ title, target: parseInt(target, 10) || 1, unit });
    setTitle('');
    setTarget('5');
    setUnit('');
  };

  const completedCount = goals.filter((g) => g.current >= g.target).length;

  return (
    <motion.section
      id="intern-goals"
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="room-card rounded-[26px] border-[1.5px] border-[#E8C5D8] p-5 sm:p-6 space-y-4 font-soft"
      style={{
        background: 'linear-gradient(155deg, #FEF4F9 0%, #FFFDF8 60%, #FFF8EA 100%)',
        boxShadow: '0 8px 24px rgba(138, 43, 99, 0.05)',
      }}
      aria-label="This week's career goals"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#842A5B]">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#E07AB5]" />
            Weekly focus
          </span>
          <h2 className="font-serif-editorial m-0 mt-0.5 text-[30px] font-bold text-[#141414] leading-tight">
            This week’s career goals
          </h2>
        </div>

        {goals.length > 0 && (
          <span className="rounded-full bg-white/85 border border-[#E6C4D7] px-3 py-1 text-[12px] font-bold text-[#7A2150] tabular-nums">
            {completedCount}/{goals.length} completed
          </span>
        )}
      </div>

      {/* Add goal form */}
      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a weekly goal..."
          className="sm:col-span-6 rounded-full border border-[#E5C9D8] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
        />
        <input
          type="number"
          min={1}
          max={500}
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          aria-label="Target count"
          className="sm:col-span-2 rounded-full border border-[#E5C9D8] bg-white px-3 py-2 text-[13px] font-semibold text-[#141414] tabular-nums focus:outline-none focus:border-[#8A2B63]"
        />
        <input
          type="text"
          value={unit}
          onChange={(e) => setUnit(e.target.value)}
          placeholder="unit (apps)"
          className="sm:col-span-2 rounded-full border border-[#E5C9D8] bg-white px-3 py-2 text-[12.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
        />
        <button
          type="submit"
          className="sm:col-span-2 rounded-full bg-[#141414] hover:bg-[#8A2B63] text-white border-0 px-3 py-2 text-[12.5px] font-bold cursor-pointer transition-colors"
        >
          + Add
        </button>
      </form>

      {/* Subtle one-click suggestion chips */}
      {goals.length === 0 && (
        <div className="space-y-1.5">
          <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#8E657A]">
            Quick ideas to add
          </span>
          <div className="flex flex-wrap gap-1.5">
            {WEEKLY_GOAL_TEMPLATES.map((tpl) => (
              <button
                key={tpl.title}
                type="button"
                onClick={() => onAddGoal({ title: tpl.title, target: tpl.target, unit: tpl.unit })}
                className="rounded-full bg-white hover:bg-[#FCE8F2] border border-[#E7C9DA] px-3 py-1 text-[12px] font-semibold text-[#66314B] cursor-pointer transition-colors"
              >
                + {tpl.title} ({tpl.target})
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Goal rows */}
      {goals.length > 0 && (
        <div className="space-y-2.5">
          {goals.map((g) => {
            const pct = g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
            const done = g.current >= g.target;
            return (
              <div
                key={g.id}
                className="rounded-[18px] border p-3.5 space-y-2 transition-colors"
                style={{
                  backgroundColor: done ? '#F1F7E7' : '#FFFFFF',
                  borderColor: done ? '#B2CC8A' : '#EEDAE5',
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span
                      className="text-[14.5px] font-bold"
                      style={{
                        color: done ? '#3B581E' : '#141414',
                        textDecoration: done ? 'line-through' : 'none',
                      }}
                    >
                      {g.title}
                    </span>
                    <span className="ml-2 font-pixel text-[12.5px] font-bold text-[#7D5E70] tabular-nums">
                      {g.current}/{g.target} {g.unit}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={g.current === 0}
                      onClick={() => onAdjustGoal(g.id, -1)}
                      aria-label={`Decrease ${g.title}`}
                      className="w-7 h-7 rounded-full bg-[#F7EFF3] hover:bg-[#ECD8E2] disabled:opacity-35 border-0 font-bold cursor-pointer"
                    >
                      −
                    </button>
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.9 }}
                      disabled={done}
                      onClick={() => onAdjustGoal(g.id, 1)}
                      aria-label={`Increase ${g.title}`}
                      className="w-7 h-7 rounded-full border-0 text-white font-bold cursor-pointer disabled:opacity-45"
                      style={{ backgroundColor: done ? '#7C9A51' : '#8A2B63' }}
                    >
                      +
                    </motion.button>
                    <button
                      type="button"
                      onClick={() => onRemoveGoal(g.id)}
                      aria-label={`Remove ${g.title}`}
                      className="w-6 h-6 rounded-full bg-transparent hover:bg-[#FCE6EE] border-0 text-[#9A7A8B] hover:text-[#8A2B63] text-[14px] cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                </div>

                <div className="h-[7px] w-full rounded-full bg-[#F4EBF0] overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    className="h-full rounded-full"
                    style={{
                      background: done
                        ? '#7C9A51'
                        : 'linear-gradient(90deg, #F5B8DA 0%, #E07AB5 100%)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.section>
  );
}
