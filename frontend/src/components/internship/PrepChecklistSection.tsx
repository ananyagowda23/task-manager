import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  PREP_CATEGORY_META,
  type PrepCategoryId,
  type PrepChecklistItem,
} from '../../types/internship';

const CATEGORIES: readonly PrepCategoryId[] = ['resume', 'coding', 'technical', 'professional'];

interface PrepChecklistSectionProps {
  items: PrepChecklistItem[];
  onToggleItem: (id: string) => void;
  onAddItem: (category: PrepCategoryId, label: string) => void;
  onRemoveItem: (id: string) => void;
}

export function PrepChecklistSection({
  items,
  onToggleItem,
  onAddItem,
  onRemoveItem,
}: PrepChecklistSectionProps) {
  const [drafts, setDrafts] = useState<Partial<Record<PrepCategoryId, string>>>({});

  const totalDone = items.filter((i) => i.done).length;
  const totalPct = items.length > 0 ? Math.round((totalDone / items.length) * 100) : 0;

  const handleAdd = (e: FormEvent, category: PrepCategoryId) => {
    e.preventDefault();
    const val = (drafts[category] ?? '').trim();
    if (!val) return;
    onAddItem(category, val);
    setDrafts((prev) => ({ ...prev, [category]: '' }));
  };

  return (
    <motion.section
      id="intern-prep"
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="room-card rounded-[26px] bg-[#FFFDF8] border-[1.5px] border-[#C9D8B2] p-5 sm:p-6 space-y-4 font-soft"
      style={{ boxShadow: '0 8px 24px rgba(104, 126, 74, 0.06)' }}
      aria-label="Getting interview-ready preparation tracker"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#456125]">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#7C9A51]" />
            Preparation tracker
          </span>
          <h2 className="font-serif-editorial m-0 mt-0.5 text-[32px] font-bold text-[#141414] leading-tight">
            Getting interview-ready
          </h2>
        </div>

        <span className="rounded-full bg-[#EFF6E5] border border-[#BFD49C] px-3 py-1 text-[12.5px] font-bold text-[#3A581B] tabular-nums">
          {totalDone}/{items.length} done · {totalPct}%
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {CATEGORIES.map((cat) => {
          const meta = PREP_CATEGORY_META[cat];
          const catItems = items.filter((i) => i.category === cat);
          const done = catItems.filter((i) => i.done).length;
          const pct = catItems.length > 0 ? Math.round((done / catItems.length) * 100) : 0;

          return (
            <div
              key={cat}
              className="rounded-[22px] border-[1.5px] p-4 sm:p-5 space-y-3"
              style={{ background: meta.surface, borderColor: meta.border }}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif-editorial m-0 text-[24px] font-bold text-[#141414] leading-tight">
                    {meta.title}
                  </h3>
                  <span className="font-pixel text-[12.5px] font-bold tabular-nums" style={{ color: meta.textColor }}>
                    {done}/{catItems.length}
                  </span>
                </div>
                <div className="h-[7px] w-full rounded-full bg-white/80 overflow-hidden">
                  <motion.div
                    initial={false}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.45 }}
                    className="h-full rounded-full"
                    style={{ backgroundColor: meta.accent }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                {catItems.map((item) => (
                  <div
                    key={item.id}
                    className="group flex items-center justify-between gap-2 rounded-[12px] bg-white/75 hover:bg-white px-3 py-2 transition-colors"
                  >
                    <label className="flex-1 min-w-0 flex items-center gap-2.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.done}
                        onChange={() => onToggleItem(item.id)}
                        className="w-4 h-4 accent-[#7C9A51] cursor-pointer shrink-0"
                      />
                      <span
                        className="text-[13.5px] font-semibold"
                        style={{
                          color: item.done ? '#4D6928' : '#261E22',
                          textDecoration: item.done ? 'line-through' : 'none',
                        }}
                      >
                        {item.label}
                      </span>
                    </label>
                    <button
                      type="button"
                      onClick={() => onRemoveItem(item.id)}
                      aria-label={`Remove ${item.label}`}
                      className="bg-transparent border-0 text-[#9A7D8B] hover:text-[#8A2B63] opacity-50 group-hover:opacity-100 cursor-pointer text-[14px]"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={(e) => handleAdd(e, cat)} className="flex gap-1.5 pt-0.5">
                <input
                  type="text"
                  value={drafts[cat] ?? ''}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [cat]: e.target.value }))}
                  placeholder="+ Add custom item..."
                  className="flex-1 min-w-0 rounded-full border border-white bg-white/90 px-3 py-1.5 text-[12.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                />
                <button
                  type="submit"
                  className="rounded-full border-0 px-3.5 py-1.5 text-[12px] font-bold text-white cursor-pointer hover:opacity-90"
                  style={{ backgroundColor: meta.accent }}
                >
                  Add
                </button>
              </form>
            </div>
          );
        })}
      </div>
    </motion.section>
  );
}
