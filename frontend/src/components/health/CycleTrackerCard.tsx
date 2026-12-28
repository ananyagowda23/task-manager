import { useMemo, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import type { CycleRecordDraft, CycleTrackerState } from '../../types/health';
import { addDays, formatPrettyDateIST } from '../../utils/dateIST';

interface CycleTrackerCardProps {
  todayIST: string;
  cycle: CycleTrackerState;
  onEnable: () => void;
  onDisableAndDelete: () => void;
  onAddRecord: (draft: CycleRecordDraft) => void;
  onDeleteRecord: (id: string) => void;
}

export function CycleTrackerCard({
  todayIST,
  cycle,
  onEnable,
  onDisableAndDelete,
  onAddRecord,
  onDeleteRecord,
}: CycleTrackerCardProps) {
  const [startDate, setStartDate] = useState(todayIST);
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmWipe, setConfirmWipe] = useState(false);

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!startDate) return;
    onAddRecord({
      startDate,
      endDate: endDate || undefined,
      notes: notes.trim() || undefined,
    });
    setEndDate('');
    setNotes('');
  };

  // Optional estimate strictly from >= 2 real user-entered start dates
  const estimate = useMemo(() => {
    if (cycle.records.length < 2) return null;
    const sorted = [...cycle.records].sort((a, b) => a.startDate.localeCompare(b.startDate));
    const diffs: number[] = [];
    for (let i = 1; i < sorted.length; i++) {
      const a = Date.parse(`${sorted[i - 1].startDate}T00:00:00Z`);
      const b = Date.parse(`${sorted[i].startDate}T00:00:00Z`);
      const days = Math.round((b - a) / 86400000);
      if (days >= 15 && days <= 60) diffs.push(days);
    }
    if (diffs.length === 0) return null;
    const avgDays = Math.round(diffs.reduce((s, d) => s + d, 0) / diffs.length);
    const latestStart = sorted[sorted.length - 1].startDate;
    return { avgDays, nextEstDate: addDays(latestStart, avgDays) };
  }, [cycle.records]);

  if (!cycle.enabled) {
    return (
      <section
        className="room-card rounded-[22px] bg-[#FFFDF8] border border-dashed border-[#DFB6CC] p-4 font-soft space-y-2"
        aria-label="Optional cycle tracker"
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-serif-editorial m-0 text-[22px] font-bold leading-tight text-[#2B1F25]">
              Cycle tracker
            </h2>
            <p className="m-0 mt-0.5 text-[12px] text-[#6E5663]">
              Optional & private. Disabled until you choose to turn it on.
            </p>
          </div>
          <span className="rounded-[99px] bg-[#FBF2F7] px-2 py-[2px] text-[10.5px] font-semibold text-[#8A2B63]">
            Optional
          </span>
        </div>
        <button
          type="button"
          onClick={onEnable}
          className="rounded-[99px] bg-[#FCE3F0] hover:bg-[#F5CEE2] border border-[#E6B2CE] text-[#6B2248] px-3.5 py-1.5 text-[12.5px] font-semibold cursor-pointer transition-colors"
        >
          Enable cycle tracker
        </button>
      </section>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ duration: 0.44, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden room-card rounded-[24px] border-[1.8px] border-[#EBC4D8] p-5 font-soft space-y-3"
      style={{
        background: 'linear-gradient(155deg, #FFFDFB 0%, #FCF0F6 64%, #F9E3EE 100%)',
        boxShadow: '0 6px 20px rgba(178, 108, 146, 0.12)',
      }}
      aria-label="Private cycle tracker"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-serif-editorial m-0 text-[22px] font-bold leading-tight text-[#2B1F25]">
            Cycle tracker
          </h2>
          <p className="m-0 mt-0.5 text-[11.5px] text-[#7A616E]">
            Stored privately on this device only.
          </p>
        </div>
        {confirmWipe ? (
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                onDisableAndDelete();
                setConfirmWipe(false);
              }}
              className="rounded-[99px] bg-[#8A2B63] text-white border-0 px-2.5 py-0.5 text-[11px] font-semibold cursor-pointer"
            >
              Confirm wipe
            </button>
            <button
              type="button"
              onClick={() => setConfirmWipe(false)}
              className="rounded-[99px] bg-white border border-[#DEC9D4] px-2 py-0.5 text-[11px] cursor-pointer"
            >
              No
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmWipe(true)}
            className="text-[11px] underline bg-transparent border-0 text-[#8A2B63] cursor-pointer shrink-0"
          >
            Disable & delete
          </button>
        )}
      </div>

      {estimate && (
        <div className="rounded-[12px] bg-[#FCEBF4] border border-[#EBC4D8] px-3 py-2 text-[12px] text-[#5C2240]">
          <strong>Estimated next start:</strong> {formatPrettyDateIST(estimate.nextEstDate)} ({estimate.avgDays}-day avg).
          <span className="block text-[10.5px] text-[#7E4A65] mt-0.5">
            Personal estimate only — not medical advice.
          </span>
        </div>
      )}

      <form onSubmit={handleAdd} className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <label className="text-[11px] font-semibold text-[#5A424E]">
            Start date
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-0.5 w-full rounded-[10px] border border-[#DFC4D3] bg-white px-2 py-1 text-[12px]"
            />
          </label>
          <label className="text-[11px] font-semibold text-[#5A424E]">
            End date (opt.)
            <input
              type="date"
              value={endDate}
              min={startDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-0.5 w-full rounded-[10px] border border-[#DFC4D3] bg-white px-2 py-1 text-[12px]"
            />
          </label>
        </div>
        <input
          type="text"
          maxLength={100}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Optional personal note"
          className="w-full rounded-[10px] border border-[#DFC4D3] bg-white px-2.5 py-1 text-[12px]"
        />
        <button
          type="submit"
          className="w-full rounded-[99px] bg-[#141414] text-white border-0 py-1.5 text-[12px] font-semibold cursor-pointer"
        >
          Save record
        </button>
      </form>

      {cycle.records.length === 0 ? (
        <p className="m-0 text-[12px] text-[#785F6B] text-center py-1">
          No cycle dates recorded yet.
        </p>
      ) : (
        <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
          {cycle.records.map((rec) => (
            <div
              key={rec.id}
              className="flex items-start justify-between gap-2 rounded-[10px] bg-[#FBF6F9] border border-[#ECE0E6] px-2.5 py-1.5 text-[12px]"
            >
              <div className="min-w-0">
                <div className="font-semibold text-[#3C2230]">
                  {formatPrettyDateIST(rec.startDate)}
                  {rec.endDate ? ` – ${formatPrettyDateIST(rec.endDate)}` : ''}
                </div>
                {rec.notes && <div className="text-[11px] text-[#6E5663] truncate">{rec.notes}</div>}
              </div>
              <button
                type="button"
                onClick={() => onDeleteRecord(rec.id)}
                aria-label="Delete cycle record"
                className="bg-transparent border-0 text-[#8A2B63] text-[13px] cursor-pointer shrink-0"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </motion.section>
  );
}
