import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { RoadmapTrackSeed, TrackId } from '../../types/study';
import { getTodayIST } from '../../utils/dateIST';

type NoteSectionId = TrackId | 'general';

interface StudyNote {
  id: string;
  sectionId: NoteSectionId;
  title: string;
  body: string;
  tag: string;
  pinned: boolean;
  dateIST: string;
  updatedAt: string; // ISO
}

const STORAGE_KEY = 'ananyas-room-study-notes-v1';

interface SectionTab {
  id: NoteSectionId;
  label: string;
  accent: string;
  bg: string;
  border: string;
  textColor: string;
}

function buildNoteSections(tracks: RoadmapTrackSeed[]): SectionTab[] {
  return [
    ...tracks.map((t) => ({
      id: t.id as NoteSectionId,
      label:
        t.shortTitle === 'AI Engineering'
          ? 'AI'
          : t.shortTitle === 'Cloud & DevOps'
            ? 'Cloud'
            : t.shortTitle,
      accent: t.accent,
      bg: t.surface,
      border: t.border,
      textColor: t.textColor,
    })),
    {
      id: 'general',
      label: 'General',
      accent: '#8A2B63',
      bg: 'linear-gradient(155deg, #FFFDF8 0%, #FBF0F6 100%)',
      border: '#E5CAD9',
      textColor: '#5B2140',
    },
  ];
}

function makeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `note-${crypto.randomUUID()}`;
  }
  return `note-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadNotes(): StudyNote[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StudyNote[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatShortDate(dateIST: string): string {
  if (dateIST === getTodayIST()) return 'Today';
  try {
    const dt = new Date(`${dateIST}T12:00:00Z`);
    return dt.toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return dateIST;
  }
}

export function StudyNotesSection({ tracks }: { tracks: RoadmapTrackSeed[] }) {
  const NOTE_SECTIONS = useMemo(() => buildNoteSections(tracks), [tracks]);
  const [notes, setNotes] = useState<StudyNote[]>(() => loadNotes());
  const [activeSection, setActiveSection] = useState<NoteSectionId>(tracks[1]?.id ?? tracks[0]?.id ?? 'general');
  const [search, setSearch] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);

  // Composer draft
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [draftTag, setDraftTag] = useState('');

  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editBody, setEditBody] = useState('');
  const [editTag, setEditTag] = useState('');

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
    } catch {
      // Ignore storage quota or private mode
    }
  }, [notes]);

  const countsBySection = useMemo(() => {
    const counts = new Map<NoteSectionId, number>();
    for (const n of notes) {
      counts.set(n.sectionId, (counts.get(n.sectionId) ?? 0) + 1);
    }
    return counts;
  }, [notes]);

  const currentTab = NOTE_SECTIONS.find((s) => s.id === activeSection) ?? NOTE_SECTIONS[0];

  const visibleNotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = notes.filter((n) => {
      if (q) {
        return `${n.title} ${n.body} ${n.tag}`.toLowerCase().includes(q);
      }
      return n.sectionId === activeSection;
    });
    return [...list].sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [activeSection, notes, search]);

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim() && !draftBody.trim()) return;
    const now = new Date().toISOString();
    const newNote: StudyNote = {
      id: makeId(),
      sectionId: activeSection,
      title: draftTitle.trim() || 'Quick note',
      body: draftBody.trim(),
      tag: draftTag.trim(),
      pinned: false,
      dateIST: getTodayIST(),
      updatedAt: now,
    };
    setNotes((prev) => [newNote, ...prev]);
    setDraftTitle('');
    setDraftBody('');
    setDraftTag('');
    setComposerOpen(false);
  };

  const startEdit = (note: StudyNote) => {
    setEditingId(note.id);
    setEditTitle(note.title);
    setEditBody(note.body);
    setEditTag(note.tag);
  };

  const saveEdit = (id: string) => {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === id
          ? {
              ...n,
              title: editTitle.trim() || 'Quick note',
              body: editBody.trim(),
              tag: editTag.trim(),
              updatedAt: new Date().toISOString(),
            }
          : n,
      ),
    );
    setEditingId(null);
  };

  const togglePin = (id: string) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n)));
  };

  const removeNote = (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    if (editingId === id) setEditingId(null);
  };

  return (
    <motion.section
      id="study-notes"
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="room-card rounded-[26px] bg-[#FFFDF8] border-[1.5px] border-[#E8DCE2] p-5 sm:p-6 space-y-4 font-soft"
      style={{ boxShadow: '0 8px 24px rgba(138, 43, 99, 0.05)' }}
      aria-label="Study notes notebook"
    >
      {/* Clean Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#7D5B6C]">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#E07AB5]" />
            Topic notebook
          </span>
          <h2 className="font-serif-editorial m-0 mt-0.5 text-[32px] font-bold text-[#141414] leading-tight">
            Short notes
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notes..."
            aria-label="Search study notes"
            className="w-[175px] rounded-full border-[1.5px] border-[#E5D4DD] bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#141414] placeholder:text-[#9E8B95] focus:outline-none focus:border-[#8A2B63]"
          />
          <button
            type="button"
            onClick={() => setComposerOpen((v) => !v)}
            className="rounded-full bg-[#141414] hover:bg-[#8A2B63] text-white border-0 px-4 py-1.5 text-[12.5px] font-bold cursor-pointer transition-colors whitespace-nowrap"
          >
            {composerOpen ? 'Close' : `+ Note in ${currentTab.label}`}
          </button>
        </div>
      </div>

      {/* Section Tabs: AI, Cloud, DSA, SQL, Core CS, System design, Foundations, General */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Note sections">
        {NOTE_SECTIONS.map((sec) => {
          const active = !search.trim() && activeSection === sec.id;
          const count = countsBySection.get(sec.id) ?? 0;
          return (
            <button
              key={sec.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setSearch('');
                setActiveSection(sec.id);
              }}
              className="rounded-full px-3.5 py-1.5 text-[12.5px] font-bold border cursor-pointer transition-all inline-flex items-center gap-1.5"
              style={{
                background: active ? sec.bg : '#FFFFFF',
                borderColor: active ? sec.accent : '#E7DAE1',
                color: active ? sec.textColor : '#66545E',
              }}
            >
              <span>{sec.label}</span>
              {count > 0 && (
                <span
                  className="font-pixel text-[11px] rounded-full px-1.5 leading-[1.35] bg-white/80 tabular-nums"
                  style={{ color: sec.textColor }}
                >
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Collapsible New Note Composer */}
      <AnimatePresence initial={false}>
        {composerOpen && (
          <motion.form
            onSubmit={handleCreate}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div
              className="rounded-[18px] border-[1.5px] p-4 space-y-2.5"
              style={{ background: currentTab.bg, borderColor: currentTab.border }}
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder={`Title (e.g. key ${currentTab.label} notes)`}
                  className="sm:col-span-8 rounded-[12px] border border-white/90 bg-white/90 px-3.5 py-2 text-[14px] font-bold text-[#141414] placeholder:text-[#9D8A94] focus:outline-none focus:border-[#8A2B63]"
                />
                <input
                  type="text"
                  value={draftTag}
                  onChange={(e) => setDraftTag(e.target.value)}
                  placeholder="Tag (optional)"
                  className="sm:col-span-4 rounded-[12px] border border-white/90 bg-white/90 px-3.5 py-2 text-[13px] font-semibold text-[#141414] placeholder:text-[#9D8A94] focus:outline-none focus:border-[#8A2B63]"
                />
              </div>
              <textarea
                rows={4}
                value={draftBody}
                onChange={(e) => setDraftBody(e.target.value)}
                placeholder="Write short notes, formulas, commands, or reminders here..."
                className="w-full rounded-[12px] border border-white/90 bg-white/92 px-3.5 py-2.5 text-[13.5px] font-semibold text-[#1E181B] placeholder:text-[#9D8A94] leading-relaxed resize-y focus:outline-none focus:border-[#8A2B63]"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="rounded-full bg-white/80 hover:bg-white border-0 px-4 py-1.5 text-[12px] font-bold text-[#5E4A54] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full border-0 px-4 py-1.5 text-[12px] font-bold text-white cursor-pointer hover:opacity-90"
                  style={{ backgroundColor: currentTab.accent }}
                >
                  Save note
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Notes Grid */}
      {visibleNotes.length === 0 ? (
        <div
          className="rounded-[18px] border border-dashed py-8 px-4 text-center space-y-1.5"
          style={{ borderColor: currentTab.border, background: 'rgba(252,248,250,0.7)' }}
        >
          <p className="m-0 font-serif-editorial text-[24px] font-bold text-[#5B4752]">
            {search.trim()
              ? `No notes matching “${search}”`
              : `No ${currentTab.label} notes yet`}
          </p>
          {!search.trim() && (
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="mt-1 rounded-full bg-white hover:bg-[#141414] hover:text-white border border-[#E2CED8] px-4 py-1.5 text-[12.5px] font-bold text-[#5C2241] cursor-pointer transition-colors"
            >
              + Write your first {currentTab.label} note
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {visibleNotes.map((note) => {
            const sec = NOTE_SECTIONS.find((s) => s.id === note.sectionId) ?? currentTab;
            const isEditing = editingId === note.id;

            return (
              <article
                key={note.id}
                className="rounded-[20px] border-[1.5px] p-4 flex flex-col justify-between gap-2.5 journal-diary-paper"
                style={{
                  borderColor: note.pinned ? sec.accent : sec.border,
                }}
              >
                {isEditing ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full rounded-[10px] border border-[#DFCED7] bg-white px-2.5 py-1.5 text-[14px] font-bold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                    />
                    <input
                      type="text"
                      value={editTag}
                      onChange={(e) => setEditTag(e.target.value)}
                      placeholder="Tag (optional)"
                      className="w-full rounded-[10px] border border-[#DFCED7] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#5C4A54] focus:outline-none focus:border-[#8A2B63]"
                    />
                    <textarea
                      rows={4}
                      value={editBody}
                      onChange={(e) => setEditBody(e.target.value)}
                      className="w-full rounded-[10px] border border-[#DFCED7] bg-white px-2.5 py-2 text-[13px] font-semibold text-[#1E181B] resize-y focus:outline-none focus:border-[#8A2B63]"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-full bg-[#F3ECF0] border-0 px-3 py-1 text-[11.5px] font-bold text-[#5C4A54] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(note.id)}
                        className="rounded-full bg-[#141414] border-0 px-3 py-1 text-[11.5px] font-bold text-white cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="m-0 text-[15.5px] font-bold text-[#141414] leading-snug">
                          {note.pinned && (
                            <span
                              aria-label="Pinned"
                              className="inline-block w-2 h-2 rounded-full mr-1.5 align-middle"
                              style={{ backgroundColor: sec.accent }}
                            />
                          )}
                          {note.title}
                        </h3>
                        <span
                          className="rounded-full px-2 py-[1px] text-[10.5px] font-bold shrink-0"
                          style={{ background: sec.bg, color: sec.textColor, border: `1px solid ${sec.border}` }}
                        >
                          {sec.label}
                        </span>
                      </div>

                      {note.body && (
                        <p className="m-0 text-[13.5px] text-[#352A30] whitespace-pre-wrap leading-relaxed">
                          {note.body}
                        </p>
                      )}
                    </div>

                    <div className="pt-2 border-t border-[#EFE5EA] flex items-center justify-between gap-2 text-[11.5px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-semibold text-[#8A7681]">
                          {formatShortDate(note.dateIST)}
                        </span>
                        {note.tag && (
                          <span className="rounded-full bg-[#FAF2F6] border border-[#EBD6E2] px-2 py-[1px] font-bold text-[#7A3557] truncate">
                            #{note.tag}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => togglePin(note.id)}
                          aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
                          className="bg-transparent border-0 px-1.5 py-0.5 text-[11.5px] font-bold cursor-pointer hover:text-[#141414]"
                          style={{ color: note.pinned ? sec.accent : '#93808B' }}
                        >
                          {note.pinned ? 'Unpin' : 'Pin'}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(note)}
                          className="bg-transparent border-0 px-1.5 py-0.5 text-[11.5px] font-bold text-[#7B6672] hover:text-[#141414] cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => removeNote(note.id)}
                          aria-label={`Delete ${note.title}`}
                          className="bg-transparent border-0 px-1 text-[14px] text-[#9A7D8B] hover:text-[#8A2B63] cursor-pointer"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </article>
            );
          })}
        </div>
      )}
    </motion.section>
  );
}
