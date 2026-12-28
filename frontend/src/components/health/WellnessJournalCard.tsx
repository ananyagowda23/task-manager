import { useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  WELLNESS_MOODS,
  type WellnessJournalDraft,
  type WellnessJournalEntry,
  type WellnessMood,
} from '../../types/health';
import { formatPrettyDateIST } from '../../utils/dateIST';

interface WellnessJournalCardProps {
  todayIST: string;
  entries: WellnessJournalEntry[];
  onAdd: (draft: WellnessJournalDraft) => void;
  onUpdate: (id: string, draft: WellnessJournalDraft) => void;
  onDelete: (id: string) => void;
}

function formatDateTimeIST(iso: string): string {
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

export function WellnessJournalCard({
  todayIST,
  entries,
  onAdd,
  onUpdate,
  onDelete,
}: WellnessJournalCardProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WellnessJournalEntry | null>(null);
  const [date, setDate] = useState(todayIST);
  const [mood, setMood] = useState<WellnessMood>('Calm');
  const [energy, setEnergy] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [sleepQuality, setSleepQuality] = useState<1 | 2 | 3 | 4 | 5>(3);
  const [notes, setNotes] = useState('');
  const [reflection, setReflection] = useState('');
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [savedFlash, setSavedFlash] = useState(false);

  const openNew = () => {
    setEditing(null);
    setDate(todayIST);
    setMood('Calm');
    setEnergy(3);
    setSleepQuality(3);
    setNotes('');
    setReflection('');
    setModalOpen(true);
  };

  const openEdit = (entry: WellnessJournalEntry) => {
    setEditing(entry);
    setDate(entry.date);
    setMood(entry.mood);
    setEnergy(entry.energy);
    setSleepQuality(entry.sleepQuality);
    setNotes(entry.notes);
    setReflection(entry.reflection);
    setModalOpen(true);
  };

  const handleSave = (e: FormEvent) => {
    e.preventDefault();
    const draft: WellnessJournalDraft = {
      date,
      mood,
      energy,
      sleepQuality,
      notes,
      reflection,
    };
    if (editing) onUpdate(editing.id, draft);
    else onAdd(draft);
    setModalOpen(false);
    setSavedFlash(true);
    window.setTimeout(() => setSavedFlash(false), 2200);
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((entry) => {
      if (dateFilter && entry.date !== dateFilter) return false;
      if (!q) return true;
      return (
        entry.mood.toLowerCase().includes(q) ||
        entry.notes.toLowerCase().includes(q) ||
        entry.reflection.toLowerCase().includes(q)
      );
    });
  }, [dateFilter, entries, search]);

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.44, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden room-card journal-diary-paper rounded-[24px] border-[1.8px] border-[#E8BBD3] p-5 font-soft space-y-4"
      style={{ boxShadow: '0 6px 22px rgba(178, 108, 146, 0.13)' }}
      aria-label="Private wellness journal"
    >
      {/* Delicate diary flourish */}
      <svg
        aria-hidden="true"
        width={60}
        height={40}
        viewBox="0 0 60 40"
        className="pointer-events-none absolute top-2 right-2 opacity-70"
      >
        <path
          d="M40 6l1.4 4 4 1.4-4 1.4-1.4 4-1.4-4-4-1.4 4-1.4L40 6z"
          fill="#F5D867"
          className="roadmap-sparkle"
        />
        <circle cx={24} cy={15} r={2} fill="#F5B8DA" />
      </svg>

      <div className="relative z-10 flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-serif-editorial m-0 text-[30px] font-bold leading-none text-[#2B1F25]">
              Wellness journal
            </h2>
            <AnimatePresence>
              {savedFlash && (
                <motion.span
                  initial={{ opacity: 0, scale: 0.85, x: -4 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  className="rounded-[99px] bg-[#EBF5E6] border border-[#B5CE96] px-2.5 py-[2px] text-[12px] font-bold text-[#3D6022]"
                >
                  ✓ Saved!
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          <p className="m-0 mt-1 text-[13.5px] text-[#645059]">
            Private reflections on how you feel, energy, and rest — stored locally for you.
          </p>
        </div>
        <motion.button
          type="button"
          whileHover={{ y: -1 }}
          whileTap={{ scale: 0.96 }}
          onClick={openNew}
          className="rounded-[99px] bg-[#141414] hover:bg-[#8A2B63] text-white border-0 px-4 py-1.5 text-[13px] font-bold cursor-pointer transition-colors shadow-xs"
        >
          + New entry
        </motion.button>
      </div>

      {/* Filters */}
      {entries.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes or mood…"
            aria-label="Search wellness journal"
            className="flex-1 min-w-[160px] rounded-[99px] border border-[#E5CAD8] bg-white px-3.5 py-1 text-[12.5px] focus:outline-none focus:border-[#8A2B63]"
          />
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter journal by date"
            className="rounded-[99px] border border-[#E5CAD8] bg-white px-3 py-1 text-[12px]"
          />
          {(search || dateFilter) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setDateFilter('');
              }}
              className="rounded-[99px] bg-[#FBF2F7] border-0 px-2.5 py-1 text-[12px] font-semibold text-[#8A2B63] cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      )}

      {/* Entries */}
      {filtered.length === 0 ? (
        <div className="rounded-[16px] bg-[#FBF6F9] border border-dashed border-[#E6C5D7] p-4 text-center text-[13px] text-[#6B505E]">
          {entries.length === 0
            ? 'No wellness entries yet. Jot down how today feels whenever you like.'
            : 'No entries match your search.'}
        </div>
      ) : (
        <div className="relative z-10 space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
          <AnimatePresence initial={false}>
          {filtered.map((entry) => (
            <motion.article
              key={entry.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
              className="rounded-[16px] border-[1.5px] border-[#ECD7E2] bg-[#FFFFFF]/95 p-3.5 space-y-1.5 shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
                  <span className="rounded-[99px] bg-[#FCE8F2] text-[#7A2352] font-semibold px-2.5 py-[1px]">
                    {entry.mood}
                  </span>
                  <span className="font-semibold text-[#3C2B33]">
                    {formatPrettyDateIST(entry.date)}
                  </span>
                  <span className="text-[#7E6672]">
                    {formatDateTimeIST(entry.updatedAt)}
                  </span>
                </div>

                {confirmDeleteId === entry.id ? (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(entry.id);
                        setConfirmDeleteId(null);
                      }}
                      className="rounded-[99px] bg-[#8A2B63] text-white border-0 px-2 py-0.5 text-[11px] font-semibold cursor-pointer"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-[99px] bg-white border border-[#DEC9D4] px-2 py-0.5 text-[11px] cursor-pointer"
                    >
                      No
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(entry)}
                      aria-label="Edit entry"
                      className="w-6 h-6 rounded-full bg-[#FBF6F9] border border-[#E7D4DE] text-[11px] cursor-pointer"
                    >
                      ✎
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(entry.id)}
                      aria-label="Delete entry"
                      className="w-6 h-6 rounded-full bg-[#FBF6F9] border border-[#E7D4DE] text-[12px] text-[#8A2B63] cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-3 text-[12px] text-[#5C4652]">
                <span>Energy: <strong>{entry.energy}/5</strong></span>
                <span>Sleep: <strong>{entry.sleepQuality}/5</strong></span>
              </div>

              {entry.notes && (
                <p className="m-0 text-[13px] text-[#2B1F25] whitespace-pre-line">{entry.notes}</p>
              )}
              {entry.reflection && (
                <p className="m-0 font-hand text-[19px] text-[#8A2B63] leading-snug">
                  “{entry.reflection}”
                </p>
              )}
            </motion.article>
          ))}
          </AnimatePresence>
        </div>
      )}

      {/* Modal */}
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
            aria-label={editing ? 'Edit wellness entry' : 'New wellness entry'}
          >
            <motion.form
              onSubmit={handleSave}
              onClick={(e) => e.stopPropagation()}
              initial={{ scale: 0.95, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.96, y: 8, opacity: 0 }}
              className="w-full max-w-[440px] max-h-[90vh] overflow-y-auto rounded-[22px] bg-[#FFFDF8] border-2 border-[#E5A9C9] p-5 space-y-3.5 shadow-xl"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-serif-editorial m-0 text-[25px] font-bold text-[#2B1F25]">
                  {editing ? 'Edit reflection' : 'New reflection'}
                </h4>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close modal"
                  className="w-8 h-8 rounded-full bg-[#141414] text-white border-0 cursor-pointer"
                >
                  ×
                </button>
              </div>

              <label className="block text-[12.5px] font-semibold">
                Date
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1 w-full rounded-[12px] border border-[#DCBCCB] bg-white px-3 py-1.5 text-[13.5px]"
                />
              </label>

              <div className="space-y-1.5">
                <span className="block text-[12.5px] font-semibold">How do you feel?</span>
                <div className="flex flex-wrap gap-1.5">
                  {WELLNESS_MOODS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMood(m)}
                      className="rounded-[99px] px-3 py-1 text-[12px] font-semibold border cursor-pointer"
                      style={{
                        backgroundColor: mood === m ? '#FCE3F0' : '#FFFFFF',
                        borderColor: mood === m ? '#DF7AA9' : '#E7D5DF',
                        color: mood === m ? '#7A2352' : '#4E3C45',
                      }}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <span className="block text-[12.5px] font-semibold">Energy ({energy}/5)</span>
                  <div className="flex gap-1">
                    {([1, 2, 3, 4, 5] as const).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setEnergy(n)}
                        className="w-7 h-7 rounded-full border text-[12px] font-bold cursor-pointer"
                        style={{
                          backgroundColor: energy >= n ? '#F5D867' : '#FFFFFF',
                          borderColor: energy >= n ? '#D5AF31' : '#E4D3DA',
                        }}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-1">
                  <span className="block text-[12.5px] font-semibold">Sleep ({sleepQuality}/5)</span>
                  <div className="flex gap-1">
                    {([1, 2, 3, 4, 5] as const).map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setSleepQuality(n)}
                        className="w-7 h-7 rounded-full border text-[12px] font-bold cursor-pointer"
                        style={{
                          backgroundColor: sleepQuality >= n ? '#B6CBEA' : '#FFFFFF',
                          borderColor: sleepQuality >= n ? '#6D95C9' : '#E4D3DA',
                        }}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <label className="block text-[12.5px] font-semibold">
                General wellness notes
                <textarea
                  rows={2}
                  maxLength={300}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="How your body and mind felt today…"
                  className="mt-1 w-full rounded-[12px] border-[1.6px] border-[#DCBCCB] bg-white px-3 py-2 text-[13.5px] resize-none transition-shadow focus:outline-none focus:border-[#D6699F] focus:ring-2 focus:ring-[#F5B8DA]/45"
                />
              </label>

              <label className="block text-[12.5px] font-semibold">
                Self-care reflection
                <input
                  type="text"
                  maxLength={140}
                  value={reflection}
                  onChange={(e) => setReflection(e.target.value)}
                  placeholder="One gentle thing you appreciated today"
                  className="mt-1 w-full rounded-[12px] border-[1.6px] border-[#DCBCCB] bg-white px-3 py-2 text-[13.5px] transition-shadow focus:outline-none focus:border-[#D6699F] focus:ring-2 focus:ring-[#F5B8DA]/45"
                />
              </label>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-[99px] bg-[#F6EEF2] border-0 px-4 py-2 text-[13px] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-[99px] bg-[#141414] text-white border-0 px-5 py-2 text-[13px] font-semibold cursor-pointer"
                >
                  {editing ? 'Save changes' : 'Save entry'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  );
}
