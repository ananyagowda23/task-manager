import { useCallback, useState } from 'react';
import { motion } from 'framer-motion';
import { useMochi } from '../../context/MochiContext';
import { useInternship, type ApplicationDraft } from '../../hooks/useInternship';
import type { ApplicationStatus, InternshipApplication } from '../../types/internship';
import { getTodayIST } from '../../utils/dateIST';
import { EXPO_EASE, FadeRise, WordReveal } from '../motion/MotionPrimitives';
import { ApplicationModal } from './ApplicationModal';
import { ApplicationTrackerSection } from './ApplicationTrackerSection';
import { ApplyAndInterviewCards } from './ApplyAndInterviewCards';
import { CareerDeadlinesSection } from './CareerDeadlinesSection';
import { CareerPathsSection } from './CareerPathsSection';
import { PrepChecklistSection } from './PrepChecklistSection';
import { WeeklyCareerGoalsSection } from './WeeklyCareerGoalsSection';

const SECTION_LINKS = [
  { id: 'intern-applications', label: 'Applications' },
  { id: 'intern-roles', label: 'Roles' },
  { id: 'intern-prep', label: 'Prep' },
  { id: 'intern-deadlines', label: 'Deadlines' },
  { id: 'intern-goals', label: 'Weekly goals' },
] as const;

export function InternshipPage() {
  const { pushToast, triggerMode, triggerCelebration, say } = useMochi();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<InternshipApplication | null>(null);

  const handleFirstApplication = useCallback(() => {
    triggerMode('happy', 2600);
    say('Your first internship application! So proud of you!', 4000);
    pushToast('First application added!', 'Every big step starts softly.', '#F5B8DA');
  }, [pushToast, say, triggerMode]);

  const handleStatusMilestone = useCallback(
    (company: string, status: ApplicationStatus) => {
      if (status === 'offer') {
        triggerCelebration(`OFFER RECEIVED from ${company}!!`);
        pushToast('Offer received!', `Huge congrats on ${company}!`, '#9BAE64');
      } else if (status === 'interview') {
        triggerCelebration(`Interview with ${company}! You've got this!`);
        pushToast('Interview stage!', `Cheering for your ${company} round.`, '#F5B8DA');
      } else if (status === 'applied') {
        triggerMode('happy', 2200);
        say(`Sent off to ${company}! Fingers crossed~`, 3200);
        pushToast('Application sent!', company, '#B6CBEA');
      }
    },
    [pushToast, say, triggerCelebration, triggerMode],
  );

  const handlePrepGoalCompleted = useCallback(
    (label: string) => {
      triggerMode('happy', 1800);
      pushToast('Career step done!', label, '#9BAE64');
    },
    [pushToast, triggerMode],
  );

  const intern = useInternship({
    onFirstApplication: handleFirstApplication,
    onStatusMilestone: handleStatusMilestone,
    onPrepGoalCompleted: handlePrepGoalCompleted,
  });

  const handleOpenAdd = () => {
    setEditingApp(null);
    setModalOpen(true);
  };

  const handleOpenEdit = (app: InternshipApplication) => {
    setEditingApp(app);
    setModalOpen(true);
  };

  const handleSaveApp = (draft: ApplicationDraft) => {
    if (editingApp) {
      intern.updateApplication(editingApp.id, draft);
      pushToast('Application updated', `${draft.company} · ${draft.role}`, '#FBF5E6');
    } else {
      intern.addApplication(draft);
    }
  };

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const todayFormatted = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date(`${getTodayIST()}T12:00:00Z`));

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3, ease: EXPO_EASE }}
      className="relative flex flex-col gap-7 pb-[110px] font-soft"
    >
      {/* Subtle drifting pastel orbs */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-0 overflow-hidden">
        <span className="health-orb-a absolute top-[10%] right-[8%] w-[360px] h-[360px] rounded-full opacity-35" />
        <span className="health-orb-b absolute bottom-[12%] left-[18%] w-[380px] h-[380px] rounded-full opacity-30" />
      </div>

      {/* Editorial Header */}
      <header
        className="relative z-10 rounded-[28px] border-[1.5px] border-[#E7CBD9] px-5 sm:px-8 py-6 sm:py-7"
        style={{
          background:
            'linear-gradient(145deg, rgba(255,253,248,0.96) 0%, rgba(252,237,245,0.92) 52%, rgba(235,244,225,0.9) 100%)',
          boxShadow: '0 8px 28px rgba(138, 43, 99, 0.06)',
        }}
      >
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="inline-flex items-center gap-2 text-[11.5px] font-bold uppercase tracking-[0.22em] text-[#7D4B66]">
              <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#E07AB5]" />
              {todayFormatted} · IST
            </span>
            <h1 className="font-serif-editorial m-0 text-[40px] sm:text-[54px] font-bold leading-[0.98] tracking-[-0.025em]">
              <WordReveal
                text="My little career corner"
                wordClassName="health-title-shimmer"
                stagger={0.055}
                duration={0.78}
              />
            </h1>
            <p className="m-0 font-sans text-[15px] sm:text-[16px] font-medium text-[#664A5B]">
              One thoughtful application, one small win at a time.
            </p>
          </div>

          <nav className="flex flex-wrap gap-1.5" aria-label="Internship sections">
            {SECTION_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollTo(link.id)}
                className="rounded-full bg-white/85 hover:bg-[#141414] hover:text-white border border-[#DECED8] px-3.5 py-1.5 text-[12.5px] font-bold text-[#4C3944] cursor-pointer transition-colors"
              >
                {link.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* Dynamic Overview KPI Strip (5 real calculated counters) */}
      <FadeRise className="relative z-10" immediate delay={0.08}>
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3" aria-label="Application overview">
        {[
          {
            label: 'Total applications',
            value: intern.summary.total,
            bg: 'linear-gradient(155deg, #FFFDF8 0%, #FBF3E8 100%)',
            border: '#E6D6C0',
            text: '#5B452C',
          },
          {
            label: 'In progress',
            value: intern.summary.inProgress,
            bg: 'linear-gradient(155deg, #EEF5FD 0%, #DCEAF9 100%)',
            border: '#C0D5EE',
            text: '#1E3C60',
          },
          {
            label: 'Interviews',
            value: intern.summary.interviews,
            bg: 'linear-gradient(155deg, #FEF2F8 0%, #F9E0EE 100%)',
            border: '#EBBFD8',
            text: '#5B1F3F',
          },
          {
            label: 'Offers received',
            value: intern.summary.offers,
            bg: 'linear-gradient(155deg, #F1F7E7 0%, #E1EED0 100%)',
            border: '#C2D5A5',
            text: '#2B4217',
          },
          {
            label: 'To follow up',
            value: intern.summary.followUps,
            bg: 'linear-gradient(155deg, #FFF9EB 0%, #FAECC9 100%)',
            border: '#EAD19F',
            text: '#6A4A17',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="room-card rounded-[20px] border-[1.5px] p-4 flex flex-col justify-between gap-1"
            style={{ background: card.bg, borderColor: card.border }}
          >
            <span className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: card.text }}>
              {card.label}
            </span>
            <span className="font-pixel text-[36px] sm:text-[40px] font-bold leading-none tabular-nums" style={{ color: card.text }}>
              {card.value}
            </span>
          </div>
        ))}
      </section>
      </FadeRise>

      {/* Main Application Tracker */}
      <FadeRise className="relative z-10">
        <ApplicationTrackerSection
          applications={intern.applications}
          todayIST={intern.todayIST}
          onAddClick={handleOpenAdd}
          onEditClick={handleOpenEdit}
          onChangeStatus={intern.changeApplicationStatus}
          onDelete={intern.deleteApplication}
        />
      </FadeRise>

      {/* Roles I'm Exploring (connected to real Study roadmap + projects) */}
      <FadeRise className="relative z-10">
        <CareerPathsSection
          preferredRoleIds={intern.preferredRoleIds}
          completedStudyTopicIds={intern.completedStudyTopicIds}
          studyProjects={intern.studyProjects}
          onTogglePreferredRole={intern.togglePreferredRole}
        />
      </FadeRise>

      {/* Getting Interview-Ready Checklists */}
      <FadeRise className="relative z-10">
        <PrepChecklistSection
          items={intern.prepItems}
          onToggleItem={intern.togglePrepItem}
          onAddItem={intern.addPrepItem}
          onRemoveItem={intern.removePrepItem}
        />
      </FadeRise>

      {/* 4. Apply & Network + 5. Interview & Offer Checklists */}
      <FadeRise className="relative z-10">
        <ApplyAndInterviewCards />
      </FadeRise>

      {/* Deadlines & Weekly Career Goals Side-by-Side */}
      <FadeRise className="relative z-10 grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
        <CareerDeadlinesSection
          todayIST={intern.todayIST}
          applications={intern.applications}
          events={intern.events}
          onAddEvent={intern.addEvent}
          onUpdateEvent={intern.updateEvent}
          onRemoveEvent={intern.removeEvent}
        />
        <WeeklyCareerGoalsSection
          goals={intern.weeklyGoals}
          onAddGoal={intern.addWeeklyGoal}
          onAdjustGoal={intern.adjustWeeklyGoal}
          onRemoveGoal={intern.removeWeeklyGoal}
        />
      </FadeRise>

      {/* Add / Edit Application Modal */}
      <ApplicationModal
        open={modalOpen}
        editingApp={editingApp}
        onClose={() => setModalOpen(false)}
        onSave={handleSaveApp}
      />
    </motion.div>
  );
}
