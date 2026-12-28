import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  APPLICATION_STATUS_META,
  APPLICATION_STATUS_ORDER,
  type ApplicationStatus,
  type InternshipApplication,
} from '../../types/internship';

type SortKey = 'deadline' | 'dateApplied' | 'status';

interface ApplicationTrackerSectionProps {
  applications: InternshipApplication[];
  todayIST: string;
  onAddClick: () => void;
  onEditClick: (app: InternshipApplication) => void;
  onChangeStatus: (id: string, status: ApplicationStatus) => void;
  onDelete: (id: string) => void;
}

function formatDateBadge(dateStr: string): string {
  if (!dateStr) return '';
  try {
    const dt = new Date(`${dateStr}T12:00:00Z`);
    return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  } catch {
    return dateStr;
  }
}

export function ApplicationTrackerSection({
  applications,
  todayIST,
  onAddClick,
  onEditClick,
  onChangeStatus,
  onDelete,
}: ApplicationTrackerSectionProps) {
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('deadline');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const countsByStatus = useMemo(() => {
    const map = new Map<ApplicationStatus, number>();
    for (const a of applications) {
      map.set(a.status, (map.get(a.status) ?? 0) + 1);
    }
    return map;
  }, [applications]);

  const visibleApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = applications.filter((a) => {
      if (statusFilter !== 'all' && a.status !== statusFilter) return false;
      if (q) {
        const hay = `${a.company} ${a.role} ${a.location} ${a.requiredSkills.join(' ')} ${a.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'deadline') {
        if (!a.deadline && !b.deadline) return b.updatedAt.localeCompare(a.updatedAt);
        if (!a.deadline) return 1;
        if (!b.deadline) return -1;
        return a.deadline.localeCompare(b.deadline);
      }
      if (sortBy === 'dateApplied') {
        if (!a.dateApplied && !b.dateApplied) return b.updatedAt.localeCompare(a.updatedAt);
        if (!a.dateApplied) return 1;
        if (!b.dateApplied) return -1;
        return b.dateApplied.localeCompare(a.dateApplied);
      }
      return APPLICATION_STATUS_ORDER.indexOf(a.status) - APPLICATION_STATUS_ORDER.indexOf(b.status);
    });
  }, [applications, search, sortBy, statusFilter]);

  return (
    <motion.section
      id="intern-applications"
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="room-card rounded-[26px] bg-[#FFFDF8] border-[1.5px] border-[#E8D2DF] p-5 sm:p-6 space-y-4 font-soft"
      style={{ boxShadow: '0 8px 26px rgba(138, 43, 99, 0.05)' }}
      aria-label="Internship application tracker"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#7D2B56]">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#E07AB5]" />
            Application pipeline
          </span>
          <h2 className="font-serif-editorial m-0 mt-0.5 text-[32px] font-bold text-[#141414] leading-tight">
            Applications
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, role, skill..."
            aria-label="Search applications"
            className="w-full sm:w-[210px] rounded-full border-[1.5px] border-[#E4D1DC] bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#141414] placeholder:text-[#9D8A95] focus:outline-none focus:border-[#8A2B63]"
          />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            aria-label="Sort applications"
            className="rounded-full border-[1.5px] border-[#E4D1DC] bg-white px-3 py-1.5 text-[12.5px] font-bold text-[#4F3B46] focus:outline-none focus:border-[#8A2B63]"
          >
            <option value="deadline">Sort: Deadline</option>
            <option value="dateApplied">Sort: Date applied</option>
            <option value="status">Sort: Status</option>
          </select>
          <button
            type="button"
            onClick={onAddClick}
            className="rounded-full bg-[#141414] hover:bg-[#8A2B63] text-white border-0 px-4 py-1.5 text-[12.5px] font-bold cursor-pointer transition-colors whitespace-nowrap"
          >
            + Add application
          </button>
        </div>
      </div>

      {/* Visual Status Pipeline Chips */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by application status">
        <button
          type="button"
          onClick={() => setStatusFilter('all')}
          aria-pressed={statusFilter === 'all'}
          className="rounded-full px-3 py-1 text-[12px] font-bold border cursor-pointer transition-colors inline-flex items-center gap-1.5"
          style={{
            backgroundColor: statusFilter === 'all' ? '#141414' : '#FFFFFF',
            borderColor: statusFilter === 'all' ? '#141414' : '#E2D2DC',
            color: statusFilter === 'all' ? '#FFFFFF' : '#5E4B55',
          }}
        >
          <span>All</span>
          <span className="font-pixel text-[11px] tabular-nums opacity-80">{applications.length}</span>
        </button>

        {APPLICATION_STATUS_ORDER.map((st) => {
          const meta = APPLICATION_STATUS_META[st];
          const count = countsByStatus.get(st) ?? 0;
          const active = statusFilter === st;
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              aria-pressed={active}
              className="rounded-full px-3 py-1 text-[12px] font-bold border cursor-pointer transition-colors inline-flex items-center gap-1.5"
              style={{
                backgroundColor: active ? meta.border : meta.bg,
                borderColor: meta.border,
                color: active ? '#141414' : meta.color,
              }}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: meta.dot }} aria-hidden="true" />
              <span>{meta.label}</span>
              {count > 0 && (
                <span className="font-pixel text-[11px] bg-white/80 rounded-full px-1.5 tabular-nums">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Company Cards Grid */}
      {visibleApps.length === 0 ? (
        <div className="rounded-[20px] border border-dashed border-[#E4CBD8] bg-[#FCF7FA] py-10 px-4 text-center space-y-2">
          <p className="m-0 font-serif-editorial text-[26px] font-bold text-[#5C3A4C]">
            {applications.length === 0 ? 'Your pipeline starts gently here' : 'No matching applications'}
          </p>
          <p className="m-0 text-[13.5px] text-[#7A616E]">
            {applications.length === 0
              ? 'Add real internships you discover — no fake listings are pre-filled.'
              : 'Try clearing your search or switching the status filter.'}
          </p>
          {applications.length === 0 && (
            <button
              type="button"
              onClick={onAddClick}
              className="mt-1 rounded-full bg-[#141414] hover:bg-[#8A2B63] text-white border-0 px-5 py-2 text-[13px] font-bold cursor-pointer transition-colors"
            >
              + Add your first application
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {visibleApps.map((app) => {
            const meta = APPLICATION_STATUS_META[app.status];
            const isOverdue = Boolean(
              app.deadline &&
                app.deadline < todayIST &&
                app.status !== 'applied' &&
                app.status !== 'offer' &&
                app.status !== 'rejected' &&
                app.status !== 'withdrawn',
            );

            return (
              <article
                key={app.id}
                className="rounded-[20px] border-[1.5px] bg-white p-4 sm:p-5 flex flex-col justify-between gap-3 transition-shadow hover:shadow-md"
                style={{ borderColor: meta.border }}
              >
                <div className="space-y-2.5">
                  {/* Top: Company + Role + Status Select */}
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="m-0 text-[18px] font-bold text-[#141414] leading-tight">
                          {app.company}
                        </h3>
                        <span className="rounded-full bg-[#F7F2F5] border border-[#E7DCE2] px-2 py-[1px] text-[11px] font-bold text-[#5E4954]">
                          {app.workMode}
                        </span>
                      </div>
                      <p className="m-0 mt-0.5 text-[14px] font-semibold text-[#664B59]">
                        {app.role}
                      </p>
                    </div>

                    <select
                      value={app.status}
                      onChange={(e) => onChangeStatus(app.id, e.target.value as ApplicationStatus)}
                      aria-label={`Change status for ${app.company}`}
                      className="rounded-full border px-3 py-1 text-[11.5px] font-bold cursor-pointer focus:outline-none"
                      style={{
                        backgroundColor: meta.bg,
                        borderColor: meta.border,
                        color: meta.color,
                      }}
                    >
                      {APPLICATION_STATUS_ORDER.map((st) => (
                        <option key={st} value={st}>
                          {APPLICATION_STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Metadata pills */}
                  <div className="flex flex-wrap gap-1.5 text-[12px] font-semibold text-[#5E4F57]">
                    {app.location && (
                      <span className="rounded-full bg-[#FAF6F0] px-2.5 py-0.5">{app.location}</span>
                    )}
                    {app.duration && (
                      <span className="rounded-full bg-[#FAF6F0] px-2.5 py-0.5">{app.duration}</span>
                    )}
                    {app.stipend && (
                      <span className="rounded-full bg-[#EFF6E5] px-2.5 py-0.5 text-[#3B591F]">
                        {app.stipend}
                      </span>
                    )}
                    {app.deadline && (
                      <span
                        className="rounded-full px-2.5 py-0.5 font-bold"
                        style={{
                          backgroundColor: isOverdue ? '#FCE6EC' : '#FFF6E2',
                          color: isOverdue ? '#91234A' : '#7A5418',
                        }}
                      >
                        Due: {formatDateBadge(app.deadline)}
                      </span>
                    )}
                    {app.dateApplied && (
                      <span className="rounded-full bg-[#EEF5FD] px-2.5 py-0.5 text-[#234C7A]">
                        Applied: {formatDateBadge(app.dateApplied)}
                      </span>
                    )}
                    {app.interviewDate && (
                      <span className="rounded-full bg-[#FCEBF4] px-2.5 py-0.5 text-[#842A5B] font-bold">
                        Interview: {formatDateBadge(app.interviewDate)}
                      </span>
                    )}
                    {app.nextFollowUpDate && (
                      <span className="rounded-full bg-[#F4F1FD] px-2.5 py-0.5 text-[#463580]">
                        Follow-up: {formatDateBadge(app.nextFollowUpDate)}
                      </span>
                    )}
                  </div>

                  {/* Required skills */}
                  {app.requiredSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {app.requiredSkills.map((sk) => (
                        <span
                          key={sk}
                          className="rounded-[8px] bg-[#FCF7FA] border border-[#EBDCE4] px-2 py-0.5 text-[11.5px] font-bold text-[#6E3D56]"
                        >
                          {sk}
                        </span>
                      ))}
                    </div>
                  )}

                  {app.notes && (
                    <p className="m-0 text-[13px] text-[#4C3F46] leading-relaxed">{app.notes}</p>
                  )}

                  {app.interviewNotes && (
                    <p className="m-0 rounded-[12px] bg-[#FCF4F8] border border-[#EDD5E2] px-3 py-2 text-[12.5px] text-[#66314C]">
                      <strong>Interview notes:</strong> {app.interviewNotes}
                    </p>
                  )}
                </div>

                {/* Actions Footer */}
                <div className="pt-2.5 border-t border-[#F2E8ED] flex flex-wrap items-center justify-between gap-2 text-[12px]">
                  <div>
                    {app.jobUrl ? (
                      <a
                        href={app.jobUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-full bg-[#EEF5FD] hover:bg-[#DCEAF9] border border-[#BDD3EE] px-3 py-1 font-bold text-[#224C7A] no-underline"
                      >
                        Open posting ↗
                      </a>
                    ) : (
                      <span className="text-[#9E8A95] font-semibold">No link added</span>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onEditClick(app)}
                      className="rounded-full bg-[#F7EFF3] hover:bg-[#EBD8E2] border-0 px-3 py-1 font-bold text-[#5C3649] cursor-pointer"
                    >
                      Edit
                    </button>
                    {confirmDeleteId === app.id ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FCE8EF] border border-[#E5B8CB] px-2 py-0.5 text-[11px] font-bold text-[#7A2150]">
                        Delete?
                        <button
                          type="button"
                          onClick={() => {
                            onDelete(app.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded-full bg-[#8A2B63] text-white border-0 px-2 py-0.5 cursor-pointer"
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="bg-transparent border-0 text-[#5C4552] cursor-pointer px-1"
                        >
                          No
                        </button>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(app.id)}
                        className="rounded-full bg-transparent hover:bg-[#FCE6EE] border-0 px-2.5 py-1 font-bold text-[#8E6275] hover:text-[#8A2B63] cursor-pointer"
                      >
                        Delete
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </motion.section>
  );
}
