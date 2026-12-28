import { useMemo, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  EVENT_TYPE_META,
  type CareerEvent,
  type CareerEventType,
  type InternshipApplication,
} from '../../types/internship';
import type { CareerEventDraft } from '../../hooks/useInternship';
import { addDays } from '../../utils/dateIST';

interface CombinedDateItem {
  id: string;
  date: string;
  title: string;
  type: CareerEventType;
  note: string;
  source: 'manual' | 'application';
  eventRef?: CareerEvent;
}

interface CareerDeadlinesSectionProps {
  todayIST: string;
  applications: InternshipApplication[];
  events: CareerEvent[];
  onAddEvent: (draft: CareerEventDraft) => void;
  onUpdateEvent: (id: string, draft: CareerEventDraft) => void;
  onRemoveEvent: (id: string) => void;
}

function formatPretty(dateStr: string): string {
  try {
    return new Date(`${dateStr}T12:00:00Z`).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      weekday: 'short',
    });
  } catch {
    return dateStr;
  }
}

export function CareerDeadlinesSection({
  todayIST,
  applications,
  events,
  onAddEvent,
  onUpdateEvent,
  onRemoveEvent,
}: CareerDeadlinesSectionProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<CareerEventDraft>({
    title: '',
    date: todayIST,
    type: 'deadline',
    note: '',
  });

  const soonCutoff = addDays(todayIST, 3);

  const combined = useMemo<CombinedDateItem[]>(() => {
    const items: CombinedDateItem[] = [];

    for (const ev of events) {
      items.push({
        id: ev.id,
        date: ev.date,
        title: ev.title,
        type: ev.type,
        note: ev.note,
        source: 'manual',
        eventRef: ev,
      });
    }

    for (const app of applications) {
      if (app.status === 'rejected' || app.status === 'withdrawn') continue;
      if (app.deadline && app.status !== 'applied' && app.status !== 'offer') {
        items.push({
          id: `app-due-${app.id}`,
          date: app.deadline,
          title: `${app.company} — ${app.role}`,
          type: 'deadline',
          note: 'From application tracker',
          source: 'application',
        });
      }
      if (app.interviewDate) {
        items.push({
          id: `app-int-${app.id}`,
          date: app.interviewDate,
          title: `Interview: ${app.company} (${app.role})`,
          type: 'interview',
          note: app.interviewNotes || 'From application tracker',
          source: 'application',
        });
      }
      if (app.nextFollowUpDate && app.status !== 'offer') {
        items.push({
          id: `app-fu-${app.id}`,
          date: app.nextFollowUpDate,
          title: `Follow up: ${app.company}`,
          type: 'follow-up',
          note: 'From application tracker',
          source: 'application',
        });
      }
    }

    return items.sort((a, b) => a.date.localeCompare(b.date));
  }, [applications, events]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.title.trim() || !draft.date) return;
    if (editingId) {
      onUpdateEvent(editingId, draft);
    } else {
      onAddEvent(draft);
    }
    setEditingId(null);
    setDraft({ title: '', date: todayIST, type: 'deadline', note: '' });
    setFormOpen(false);
  };

  const startEdit = (ev: CareerEvent) => {
    setEditingId(ev.id);
    setDraft({ title: ev.title, date: ev.date, type: ev.type, note: ev.note });
    setFormOpen(true);
  };

  return (
    <motion.section
      id="intern-deadlines"
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="room-card rounded-[26px] bg-[#FFFDF8] border-[1.5px] border-[#C5D8EE] p-5 sm:p-6 space-y-4 font-soft"
      style={{ boxShadow: '0 8px 24px rgba(56, 92, 144, 0.05)' }}
      aria-label="Upcoming deadlines and events"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#2F5985]">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#5A8FD1]" />
            Calendar & reminders
          </span>
          <h2 className="font-serif-editorial m-0 mt-0.5 text-[30px] font-bold text-[#141414] leading-tight">
            Upcoming deadlines
          </h2>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingId(null);
            setDraft({ title: '', date: todayIST, type: 'deadline', note: '' });
            setFormOpen((v) => !v);
          }}
          className="rounded-full bg-[#141414] hover:bg-[#3A628F] text-white border-0 px-4 py-1.5 text-[12px] font-bold cursor-pointer transition-colors"
        >
          {formOpen ? 'Close' : '+ Add event'}
        </button>
      </div>

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="rounded-[18px] bg-[#F2F7FD] border border-[#C6DAF0] p-3.5 space-y-2.5"
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              required
              value={draft.title}
              onChange={(e) => setDraft({ ...draft, title: e.target.value })}
              placeholder="Event title (e.g. OA round, resume review...)"
              className="sm:col-span-6 rounded-[11px] border border-[#C9DCF1] bg-white px-3 py-1.5 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#5A8FD1]"
            />
            <input
              type="date"
              required
              value={draft.date}
              onChange={(e) => setDraft({ ...draft, date: e.target.value })}
              className="sm:col-span-3 rounded-[11px] border border-[#C9DCF1] bg-white px-3 py-1.5 text-[13px] font-semibold text-[#141414] focus:outline-none focus:border-[#5A8FD1]"
            />
            <select
              value={draft.type}
              onChange={(e) => setDraft({ ...draft, type: e.target.value as CareerEventType })}
              className="sm:col-span-3 rounded-[11px] border border-[#C9DCF1] bg-white px-2.5 py-1.5 text-[12.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#5A8FD1]"
            >
              {Object.entries(EVENT_TYPE_META).map(([k, v]) => (
                <option key={k} value={k}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={draft.note}
              onChange={(e) => setDraft({ ...draft, note: e.target.value })}
              placeholder="Optional note..."
              className="flex-1 min-w-[160px] rounded-[11px] border border-[#C9DCF1] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#5A8FD1]"
            />
            <button
              type="submit"
              className="rounded-full bg-[#2E5D91] text-white border-0 px-4 py-1.5 text-[12px] font-bold cursor-pointer"
            >
              {editingId ? 'Save' : 'Add event'}
            </button>
          </div>
        </form>
      )}

      {combined.length === 0 ? (
        <div className="rounded-[18px] border border-dashed border-[#C7DAEF] bg-[#F6FAFF] py-7 px-4 text-center text-[13.5px] text-[#5B7088]">
          No deadlines or events yet. Deadlines, interviews, and follow-ups from your applications appear here automatically.
        </div>
      ) : (
        <div className="space-y-2">
          {combined.map((item) => {
            const meta = EVENT_TYPE_META[item.type];
            const overdue = item.date < todayIST;
            const approaching = !overdue && item.date <= soonCutoff;
            return (
              <div
                key={item.id}
                className="rounded-[16px] border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                style={{
                  backgroundColor: overdue ? '#FDF1F4' : approaching ? '#FFFAEC' : '#FFFFFF',
                  borderColor: overdue ? '#E8B8C7' : approaching ? '#ECD39B' : '#E7DFE4',
                }}
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-pixel text-[12px] font-bold text-[#3D4E61] tabular-nums">
                      {formatPretty(item.date)}
                    </span>
                    <span
                      className="rounded-full px-2 py-[1px] text-[10.5px] font-bold border"
                      style={{ backgroundColor: meta.bg, borderColor: meta.border, color: meta.color }}
                    >
                      {meta.label}
                    </span>
                    {overdue && (
                      <span className="rounded-full bg-[#9E2850] text-white px-2 py-[1px] text-[10px] font-bold">
                        Overdue
                      </span>
                    )}
                    {approaching && (
                      <span className="rounded-full bg-[#E0A83F] text-[#2B1F09] px-2 py-[1px] text-[10px] font-bold">
                        Soon
                      </span>
                    )}
                  </div>
                  <div className="text-[14px] font-bold text-[#141414]">{item.title}</div>
                  {item.note && <div className="text-[12px] text-[#6E6068]">{item.note}</div>}
                </div>

                {item.source === 'manual' && item.eventRef && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => startEdit(item.eventRef!)}
                      className="rounded-full bg-[#F5EDF1] border-0 px-2.5 py-1 text-[11px] font-bold text-[#5C4552] cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveEvent(item.id)}
                      aria-label={`Remove ${item.title}`}
                      className="w-6 h-6 rounded-full bg-transparent hover:bg-[#FCE6EE] border-0 text-[#8E6275] hover:text-[#8A2B63] text-[14px] cursor-pointer"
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
    </motion.section>
  );
}
