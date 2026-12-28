import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

type ProjectStatus = 'planned' | 'in-progress' | 'completed';

interface ProjectMilestone {
  id: string;
  title: string;
  done: boolean;
}

interface StudyProject {
  id: string;
  title: string;
  note: string;
  status: ProjectStatus;
  link: string;
  milestones: ProjectMilestone[];
  updatedAt: string; // ISO
}

const STORAGE_KEY = 'ananyas-room-projects-v1';

const STATUS_STYLE: Record<
  ProjectStatus,
  { label: string; bg: string; border: string; color: string; bar: string }
> = {
  planned: {
    label: 'Planned',
    bg: '#FAF5EE',
    border: '#E5D8C5',
    color: '#6E583B',
    bar: '#D4A86A',
  },
  'in-progress': {
    label: 'In progress',
    bg: '#EEF5FD',
    border: '#BDD4EE',
    color: '#234C7A',
    bar: '#5A8FD1',
  },
  completed: {
    label: 'Completed',
    bg: '#EFF6E5',
    border: '#B8CE95',
    color: '#3B581F',
    bar: '#7C9A51',
  },
};

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function loadProjects(): StudyProject[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StudyProject[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function ProjectsSection() {
  const [projects, setProjects] = useState<StudyProject[]>(() => loadProjects());
  const [filter, setFilter] = useState<ProjectStatus | 'all'>('all');
  const [composerOpen, setComposerOpen] = useState(false);

  // New project draft
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [link, setLink] = useState('');
  const [status, setStatus] = useState<ProjectStatus>('in-progress');
  const [starterMilestones, setStarterMilestones] = useState('');

  // Inline states
  const [milestoneDrafts, setMilestoneDrafts] = useState<Record<string, string>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editLink, setEditLink] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // Ignore storage quota / private mode
    }
  }, [projects]);

  const summary = useMemo(() => {
    const total = projects.length;
    const completed = projects.filter((p) => p.status === 'completed').length;
    const active = projects.filter((p) => p.status === 'in-progress').length;
    return { total, completed, active };
  }, [projects]);

  const visibleProjects = useMemo(
    () => (filter === 'all' ? projects : projects.filter((p) => p.status === filter)),
    [filter, projects],
  );

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const rawLink = link.trim();
    const safeLink = rawLink
      ? /^https?:\/\//i.test(rawLink)
        ? rawLink
        : `https://${rawLink}`
      : '';
    const milestones: ProjectMilestone[] = starterMilestones
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((m) => ({ id: makeId('ms'), title: m, done: false }));

    const next: StudyProject = {
      id: makeId('proj'),
      title: title.trim(),
      note: note.trim(),
      status,
      link: safeLink,
      milestones,
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) => [next, ...prev]);
    setTitle('');
    setNote('');
    setLink('');
    setStatus('in-progress');
    setStarterMilestones('');
    setComposerOpen(false);
  };

  const setProjectStatus = (id: string, nextStatus: ProjectStatus) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, status: nextStatus, updatedAt: new Date().toISOString() } : p,
      ),
    );
  };

  const toggleMilestone = (projectId: string, msId: string) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              milestones: p.milestones.map((m) =>
                m.id === msId ? { ...m, done: !m.done } : m,
              ),
              updatedAt: new Date().toISOString(),
            }
          : p,
      ),
    );
  };

  const addMilestone = (e: FormEvent, projectId: string) => {
    e.preventDefault();
    const text = (milestoneDrafts[projectId] ?? '').trim();
    if (!text) return;
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              milestones: [...p.milestones, { id: makeId('ms'), title: text, done: false }],
              updatedAt: new Date().toISOString(),
            }
          : p,
      ),
    );
    setMilestoneDrafts((prev) => ({ ...prev, [projectId]: '' }));
  };

  const removeMilestone = (projectId: string, msId: string) => {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              milestones: p.milestones.filter((m) => m.id !== msId),
              updatedAt: new Date().toISOString(),
            }
          : p,
      ),
    );
  };

  const saveEdit = (projectId: string) => {
    if (!editTitle.trim()) return;
    const rawLink = editLink.trim();
    const safeLink = rawLink
      ? /^https?:\/\//i.test(rawLink)
        ? rawLink
        : `https://${rawLink}`
      : '';
    setProjects((prev) =>
      prev.map((p) =>
        p.id === projectId
          ? {
              ...p,
              title: editTitle.trim(),
              note: editNote.trim(),
              link: safeLink,
              updatedAt: new Date().toISOString(),
            }
          : p,
      ),
    );
    setEditingId(null);
  };

  const deleteProject = (projectId: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    setConfirmDeleteId(null);
  };

  return (
    <motion.section
      id="study-projects"
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="room-card rounded-[26px] bg-[#FFFDF8] border-[1.5px] border-[#E4D5DF] p-5 sm:p-6 space-y-4 font-soft"
      style={{ boxShadow: '0 8px 24px rgba(138, 43, 99, 0.05)' }}
      aria-label="Personal projects and progress"
    >
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#6D5461]">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#9BAE64]" />
            Build & review
          </span>
          <h2 className="font-serif-editorial m-0 mt-0.5 text-[32px] font-bold text-[#141414] leading-tight">
            Projects
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {summary.total > 0 && (
            <span className="rounded-full bg-[#F5F9EE] border border-[#C6D5AE] px-3 py-1 text-[12px] font-bold text-[#3D5920] tabular-nums">
              {summary.completed}/{summary.total} done · {summary.active} active
            </span>
          )}
          <button
            type="button"
            onClick={() => setComposerOpen((v) => !v)}
            className="rounded-full bg-[#141414] hover:bg-[#8A2B63] text-white border-0 px-4 py-1.5 text-[12.5px] font-bold cursor-pointer transition-colors"
          >
            {composerOpen ? 'Close' : '+ Add project'}
          </button>
        </div>
      </div>

      {/* Filter pills (only shown when projects exist) */}
      {projects.length > 0 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter projects by status">
          {(['all', 'planned', 'in-progress', 'completed'] as const).map((st) => {
            const active = filter === st;
            const meta = st === 'all' ? null : STATUS_STYLE[st];
            return (
              <button
                key={st}
                type="button"
                onClick={() => setFilter(st)}
                aria-pressed={active}
                className="rounded-full px-3 py-1 text-[12px] font-bold border cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? (meta ? meta.border : '#141414') : '#FFFFFF',
                  borderColor: meta ? meta.border : '#E2D4DC',
                  color: active ? (meta ? '#141414' : '#FFFFFF') : (meta ? meta.color : '#5E4B55'),
                }}
              >
                {meta ? meta.label : 'All'}
              </button>
            );
          })}
        </div>
      )}

      {/* Collapsible New Project Form */}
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
            <div className="rounded-[18px] bg-[#FCF4F8] border-[1.5px] border-[#E8C9DA] p-4 space-y-2.5">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                <input
                  type="text"
                  autoFocus
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Project name..."
                  className="sm:col-span-8 rounded-[12px] border border-[#E2C8D7] bg-white px-3.5 py-2 text-[14px] font-bold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                />
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                  aria-label="Project status"
                  className="sm:col-span-4 rounded-[12px] border border-[#E2C8D7] bg-white px-3 py-2 text-[13px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                >
                  <option value="planned">Planned</option>
                  <option value="in-progress">In progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Short note (optional)..."
                className="w-full rounded-[12px] border border-[#E2C8D7] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={starterMilestones}
                  onChange={(e) => setStarterMilestones(e.target.value)}
                  placeholder="Steps, comma-separated (optional)..."
                  className="rounded-[12px] border border-[#E2C8D7] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                />
                <input
                  type="text"
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="GitHub / live link (optional)..."
                  className="rounded-[12px] border border-[#E2C8D7] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setComposerOpen(false)}
                  className="rounded-full bg-white border-0 px-4 py-1.5 text-[12px] font-bold text-[#5C4552] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-full bg-[#141414] hover:bg-[#8A2B63] border-0 px-4 py-1.5 text-[12px] font-bold text-white cursor-pointer"
                >
                  Save project
                </button>
              </div>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Projects Grid */}
      {visibleProjects.length === 0 ? (
        <div className="rounded-[18px] border border-dashed border-[#E2CBD8] bg-[#FCF7FA] py-8 px-4 text-center space-y-1.5">
          <p className="m-0 font-serif-editorial text-[24px] font-bold text-[#5C4552]">
            {projects.length === 0 ? 'No projects added yet' : `No ${filter} projects`}
          </p>
          {projects.length === 0 && (
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="mt-1 rounded-full bg-white hover:bg-[#141414] hover:text-white border border-[#E0CAD6] px-4 py-1.5 text-[12.5px] font-bold text-[#5C2241] cursor-pointer transition-colors"
            >
              + Add your first project
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {visibleProjects.map((project) => {
            const meta = STATUS_STYLE[project.status];
            const doneCount = project.milestones.filter((m) => m.done).length;
            const totalCount = project.milestones.length;
            const pct =
              totalCount > 0
                ? Math.round((doneCount / totalCount) * 100)
                : project.status === 'completed'
                  ? 100
                  : 0;
            const isEditing = editingId === project.id;

            return (
              <article
                key={project.id}
                className="rounded-[20px] border-[1.5px] bg-white p-4 flex flex-col justify-between gap-3"
                style={{ borderColor: meta.border }}
              >
                {isEditing ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full rounded-[10px] border border-[#DEC9D5] px-3 py-1.5 text-[14px] font-bold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                    />
                    <input
                      type="text"
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                      placeholder="Short note (optional)"
                      className="w-full rounded-[10px] border border-[#DEC9D5] px-3 py-1.5 text-[13px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                    />
                    <input
                      type="text"
                      value={editLink}
                      onChange={(e) => setEditLink(e.target.value)}
                      placeholder="GitHub / live link (optional)"
                      className="w-full rounded-[10px] border border-[#DEC9D5] px-3 py-1.5 text-[13px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="rounded-full bg-[#F4ECF0] border-0 px-3 py-1 text-[11.5px] font-bold text-[#5C4552] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => saveEdit(project.id)}
                        className="rounded-full bg-[#141414] border-0 px-3 py-1 text-[11.5px] font-bold text-white cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="m-0 text-[16.5px] font-bold text-[#141414] leading-snug">
                            {project.title}
                          </h3>
                          {project.note && (
                            <p className="m-0 mt-0.5 text-[13px] text-[#66545E]">{project.note}</p>
                          )}
                        </div>
                        <span className="font-pixel text-[14px] font-bold tabular-nums shrink-0" style={{ color: meta.color }}>
                          {pct}%
                        </span>
                      </div>

                      {/* Progress Bar */}
                      <div className="h-[8px] w-full rounded-full bg-[#F2EAEF] overflow-hidden">
                        <motion.div
                          initial={false}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: meta.bar }}
                        />
                      </div>

                      {/* Status Selector */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap gap-1" role="group" aria-label="Project status">
                          {(['planned', 'in-progress', 'completed'] as const).map((st) => {
                            const sm = STATUS_STYLE[st];
                            const active = project.status === st;
                            return (
                              <button
                                key={st}
                                type="button"
                                onClick={() => setProjectStatus(project.id, st)}
                                aria-pressed={active}
                                className="rounded-full px-2.5 py-0.5 text-[11px] font-bold border cursor-pointer"
                                style={{
                                  backgroundColor: active ? sm.border : '#FFFFFF',
                                  borderColor: sm.border,
                                  color: active ? '#141414' : sm.color,
                                }}
                              >
                                {sm.label}
                              </button>
                            );
                          })}
                        </div>

                        <div className="flex items-center gap-1">
                          {project.link && (
                            <a
                              href={project.link}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-full bg-[#F2F7FD] border border-[#C6DAF1] px-2.5 py-0.5 text-[11px] font-bold text-[#234C7A] no-underline"
                            >
                              Link ↗
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(project.id);
                              setEditTitle(project.title);
                              setEditNote(project.note);
                              setEditLink(project.link);
                            }}
                            aria-label={`Edit ${project.title}`}
                            className="w-6 h-6 rounded-full bg-[#F8F1F5] hover:bg-[#ECD8E3] border-0 text-[11px] text-[#5C4552] cursor-pointer"
                          >
                            ✎
                          </button>
                          {confirmDeleteId === project.id ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FCE8EF] border border-[#E5B8CB] px-1.5 py-0.5 text-[10.5px] font-bold text-[#7A2150]">
                              <button
                                type="button"
                                onClick={() => deleteProject(project.id)}
                                className="rounded-full bg-[#8A2B63] text-white border-0 px-1.5 py-0.5 cursor-pointer"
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
                              onClick={() => setConfirmDeleteId(project.id)}
                              aria-label={`Delete ${project.title}`}
                              className="w-6 h-6 rounded-full bg-transparent hover:bg-[#FCE6EE] border-0 text-[14px] text-[#8E6B7D] hover:text-[#8A2B63] cursor-pointer"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Milestone Checklist */}
                      <div className="space-y-1 pt-2 border-t border-[#F3E9EE]">
                        {project.milestones.map((ms) => (
                          <div key={ms.id} className="group flex items-center justify-between gap-2 text-[13px]">
                            <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#33272E] min-w-0">
                              <input
                                type="checkbox"
                                checked={ms.done}
                                onChange={() => toggleMilestone(project.id, ms.id)}
                                className="w-3.5 h-3.5 accent-[#7C9A51] cursor-pointer shrink-0"
                              />
                              <span
                                className="truncate sm:whitespace-normal"
                                style={{
                                  color: ms.done ? '#4E6A28' : '#2C2228',
                                  textDecoration: ms.done ? 'line-through' : 'none',
                                }}
                              >
                                {ms.title}
                              </span>
                            </label>
                            <button
                              type="button"
                              onClick={() => removeMilestone(project.id, ms.id)}
                              aria-label={`Remove ${ms.title}`}
                              className="bg-transparent border-0 text-[#9A7D8B] hover:text-[#8A2B63] opacity-60 group-hover:opacity-100 cursor-pointer text-[13px]"
                            >
                              ×
                            </button>
                          </div>
                        ))}

                        <form onSubmit={(e) => addMilestone(e, project.id)} className="flex gap-1.5 pt-1">
                          <input
                            type="text"
                            value={milestoneDrafts[project.id] ?? ''}
                            onChange={(e) =>
                              setMilestoneDrafts((prev) => ({ ...prev, [project.id]: e.target.value }))
                            }
                            placeholder="+ Add step..."
                            className="flex-1 min-w-0 rounded-full border border-[#E5D4DD] bg-[#FCF9FB] px-3 py-1 text-[12px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                          />
                          <button
                            type="submit"
                            className="rounded-full bg-[#F5E7EE] hover:bg-[#141414] hover:text-white border-0 px-3 py-1 text-[11.5px] font-bold text-[#6B2448] cursor-pointer transition-colors"
                          >
                            Add
                          </button>
                        </form>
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
