import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { EXPO_EASE } from '../motion/MotionPrimitives';
import {
  APPLICATION_STATUS_META,
  APPLICATION_STATUS_ORDER,
  type ApplicationStatus,
  type InternshipApplication,
  type WorkMode,
} from '../../types/internship';
import type { ApplicationDraft } from '../../hooks/useInternship';

interface ApplicationModalProps {
  open: boolean;
  editingApp: InternshipApplication | null;
  onClose: () => void;
  onSave: (draft: ApplicationDraft) => void;
}

const EMPTY_DRAFT: ApplicationDraft = {
  company: '',
  role: '',
  jobUrl: '',
  description: '',
  location: '',
  workMode: 'Remote',
  duration: '',
  stipend: '',
  deadline: '',
  dateApplied: '',
  status: 'interested',
  requiredSkills: [],
  notes: '',
  nextFollowUpDate: '',
  interviewDate: '',
  interviewNotes: '',
};

export function ApplicationModal({
  open,
  editingApp,
  onClose,
  onSave,
}: ApplicationModalProps) {
  const [draft, setDraft] = useState<ApplicationDraft>(EMPTY_DRAFT);
  const [skillsText, setSkillsText] = useState('');

  useEffect(() => {
    if (!open) return;
    if (editingApp) {
      setDraft({
        company: editingApp.company,
        role: editingApp.role,
        jobUrl: editingApp.jobUrl,
        description: editingApp.description,
        location: editingApp.location,
        workMode: editingApp.workMode,
        duration: editingApp.duration,
        stipend: editingApp.stipend,
        deadline: editingApp.deadline,
        dateApplied: editingApp.dateApplied,
        status: editingApp.status,
        requiredSkills: editingApp.requiredSkills,
        notes: editingApp.notes,
        nextFollowUpDate: editingApp.nextFollowUpDate,
        interviewDate: editingApp.interviewDate,
        interviewNotes: editingApp.interviewNotes,
      });
      setSkillsText(editingApp.requiredSkills.join(', '));
    } else {
      setDraft(EMPTY_DRAFT);
      setSkillsText('');
    }
  }, [editingApp, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, open]);

  if (typeof document === 'undefined') return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft.company.trim() || !draft.role.trim()) return;
    onSave({
      ...draft,
      requiredSkills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
    });
    onClose();
  };

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-[110] bg-[#141414]/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingApp ? 'Edit internship application' : 'Add internship application'}
        >
          <motion.form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: EXPO_EASE }}
            className="w-full max-w-[640px] max-h-[88vh] overflow-y-auto rounded-[26px] bg-[#FFFDF8] border-[1.5px] border-[#E8CEDC] p-5 sm:p-6 space-y-4 font-soft shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EFE4EA]">
              <h2 className="font-serif-editorial m-0 text-[30px] font-bold text-[#141414] leading-none">
                {editingApp ? 'Edit application' : 'Add application'}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="w-8 h-8 rounded-full bg-[#F7EFF3] hover:bg-[#141414] hover:text-white border-0 text-[18px] text-[#5C2241] cursor-pointer"
              >
                ×
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#6D5461]">
                  Company *
                </span>
                <input
                  type="text"
                  required
                  value={draft.company}
                  onChange={(e) => setDraft({ ...draft, company: e.target.value })}
                  placeholder="Company name"
                  className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3 py-2 text-[14px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#6D5461]">
                  Role / title *
                </span>
                <input
                  type="text"
                  required
                  value={draft.role}
                  onChange={(e) => setDraft({ ...draft, role: e.target.value })}
                  placeholder="e.g. Software Engineering Intern"
                  className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3 py-2 text-[14px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#6D5461]">
                  Status
                </span>
                <select
                  value={draft.status}
                  onChange={(e) => setDraft({ ...draft, status: e.target.value as ApplicationStatus })}
                  className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3 py-2 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                >
                  {APPLICATION_STATUS_ORDER.map((st) => (
                    <option key={st} value={st}>
                      {APPLICATION_STATUS_META[st].label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#6D5461]">
                  Work mode
                </span>
                <select
                  value={draft.workMode}
                  onChange={(e) => setDraft({ ...draft, workMode: e.target.value as WorkMode })}
                  className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3 py-2 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                >
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="On-site">On-site</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#6D5461]">
                  Location
                </span>
                <input
                  type="text"
                  value={draft.location}
                  onChange={(e) => setDraft({ ...draft, location: e.target.value })}
                  placeholder="e.g. Bengaluru / Remote"
                  className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3 py-2 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#6D5461]">
                  Job posting link
                </span>
                <input
                  type="text"
                  value={draft.jobUrl}
                  onChange={(e) => setDraft({ ...draft, jobUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3 py-2 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#6D5461]">
                  Duration
                </span>
                <input
                  type="text"
                  value={draft.duration}
                  onChange={(e) => setDraft({ ...draft, duration: e.target.value })}
                  placeholder="e.g. 2 months / 6 months"
                  className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3 py-2 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#6D5461]">
                  Stipend (optional)
                </span>
                <input
                  type="text"
                  value={draft.stipend}
                  onChange={(e) => setDraft({ ...draft, stipend: e.target.value })}
                  placeholder="e.g. ₹25,000/month"
                  className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3 py-2 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#6D5461]">
                  Deadline
                </span>
                <input
                  type="date"
                  value={draft.deadline}
                  onChange={(e) => setDraft({ ...draft, deadline: e.target.value })}
                  className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3 py-2 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#6D5461]">
                  Date applied
                </span>
                <input
                  type="date"
                  value={draft.dateApplied}
                  onChange={(e) => setDraft({ ...draft, dateApplied: e.target.value })}
                  className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3 py-2 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#6D5461]">
                  Next follow-up
                </span>
                <input
                  type="date"
                  value={draft.nextFollowUpDate}
                  onChange={(e) => setDraft({ ...draft, nextFollowUpDate: e.target.value })}
                  className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3 py-2 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#6D5461]">
                  Interview date
                </span>
                <input
                  type="date"
                  value={draft.interviewDate}
                  onChange={(e) => setDraft({ ...draft, interviewDate: e.target.value })}
                  className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3 py-2 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#6D5461]">
                Required skills (comma-separated)
              </span>
              <input
                type="text"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                placeholder="e.g. Python, SQL, FastAPI, Docker"
                className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3 py-2 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#6D5461]">
                Description / notes
              </span>
              <textarea
                rows={2}
                value={draft.notes}
                onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                placeholder="Referral details, prep reminders, role highlights..."
                className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3 py-2 text-[13px] font-semibold text-[#141414] resize-y focus:outline-none focus:border-[#8A2B63]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-[#6D5461]">
                Interview notes (optional)
              </span>
              <textarea
                rows={2}
                value={draft.interviewNotes}
                onChange={(e) => setDraft({ ...draft, interviewNotes: e.target.value })}
                placeholder="Questions asked, round info, topics to brush up..."
                className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3 py-2 text-[13px] font-semibold text-[#141414] resize-y focus:outline-none focus:border-[#8A2B63]"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#EFE4EA]">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-[#F5EDF1] border-0 px-5 py-2 text-[13px] font-bold text-[#5C4552] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#141414] hover:bg-[#8A2B63] border-0 px-6 py-2 text-[13px] font-bold text-white cursor-pointer transition-colors"
              >
                {editingApp ? 'Save changes' : 'Add application'}
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
