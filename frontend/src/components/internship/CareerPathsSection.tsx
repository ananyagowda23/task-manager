import { motion } from 'framer-motion';
import { CAREER_ROLES } from '../../data/internshipSeed';
import { TOPIC_BY_ID } from '../../data/studyRoadmapSeed';
import type { RoleId } from '../../types/internship';

interface CareerPathsSectionProps {
  preferredRoleIds: RoleId[];
  completedStudyTopicIds: Set<string>;
  studyProjects: { id: string; title: string; status: string }[];
  onTogglePreferredRole: (roleId: RoleId) => void;
}

export function CareerPathsSection({
  preferredRoleIds,
  completedStudyTopicIds,
  studyProjects,
  onTogglePreferredRole,
}: CareerPathsSectionProps) {
  return (
    <motion.section
      id="intern-roles"
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
      className="room-card rounded-[26px] bg-[#FBF5E6] border-[1.5px] border-[#E8D8BC] p-5 sm:p-6 space-y-4 font-soft"
      style={{ boxShadow: '0 8px 24px rgba(138, 102, 54, 0.05)' }}
      aria-label="Roles I'm exploring"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#7D5E2E]">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#D49A3A]" />
            Career paths
          </span>
          <h2 className="font-serif-editorial m-0 mt-0.5 text-[32px] font-bold text-[#141414] leading-tight">
            Roles I’m exploring
          </h2>
          <p className="m-0 mt-0.5 text-[13.5px] text-[#6A563B]">
            Progress connects directly to topics you’ve marked <strong>Completed</strong> on the Study page.
          </p>
        </div>

        <span className="rounded-full bg-white/85 border border-[#E5D3B3] px-3 py-1 text-[12px] font-bold text-[#6E4F20] tabular-nums">
          {preferredRoleIds.length} starred
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {CAREER_ROLES.map((role) => {
          const isPreferred = preferredRoleIds.includes(role.id);
          const total = role.roadmapTopicIds.length;
          const done = role.roadmapTopicIds.filter((id) => completedStudyTopicIds.has(id)).length;
          const pct = total > 0 ? Math.round((done / total) * 100) : 0;

          return (
            <article
              key={role.id}
              className="rounded-[22px] border-[1.5px] p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition-all"
              style={{
                background: role.surface,
                borderColor: isPreferred ? role.accent : role.border,
                boxShadow: isPreferred ? `0 0 0 2px ${role.accent}44` : undefined,
              }}
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-serif-editorial m-0 text-[24px] font-bold leading-tight text-[#141414]">
                    {role.title}
                  </h3>
                  <button
                    type="button"
                    onClick={() => onTogglePreferredRole(role.id)}
                    aria-pressed={isPreferred}
                    aria-label={isPreferred ? `Unstar ${role.title}` : `Star ${role.title}`}
                    className="rounded-full border px-2.5 py-0.5 text-[12px] font-bold cursor-pointer shrink-0 transition-colors"
                    style={{
                      backgroundColor: isPreferred ? role.accent : 'rgba(255,255,255,0.82)',
                      borderColor: isPreferred ? role.accent : role.border,
                      color: isPreferred ? '#FFFFFF' : role.textColor,
                    }}
                  >
                    {isPreferred ? '★ Focus' : '☆ Focus'}
                  </button>
                </div>

                <p className="m-0 text-[13px] text-[#40353B] leading-snug">{role.description}</p>

                {/* Real Roadmap Progress */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[12px] font-bold" style={{ color: role.textColor }}>
                    <span>Study roadmap readiness</span>
                    <span className="font-pixel tabular-nums">
                      {done}/{total} · {pct}%
                    </span>
                  </div>
                  <div className="h-[7px] w-full rounded-full bg-white/80 overflow-hidden">
                    <motion.div
                      initial={false}
                      animate={{ width: `${pct}%` }}
                      transition={{ duration: 0.5 }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: role.accent }}
                    />
                  </div>
                </div>

                {/* Key skills */}
                <div className="flex flex-wrap gap-1">
                  {role.skills.map((sk) => (
                    <span
                      key={sk}
                      className="rounded-full bg-white/75 px-2.5 py-0.5 text-[11px] font-bold text-[#3D3138]"
                    >
                      {sk}
                    </span>
                  ))}
                </div>

                {/* Related Study roadmap topics */}
                <div className="space-y-1 pt-1">
                  <span className="block text-[10.5px] font-bold uppercase tracking-[0.14em]" style={{ color: role.textColor }}>
                    Related Study topics
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {role.roadmapTopicIds.slice(0, 6).map((tid) => {
                      const t = TOPIC_BY_ID[tid];
                      if (!t) return null;
                      const isDone = completedStudyTopicIds.has(tid);
                      return (
                        <span
                          key={tid}
                          className="rounded-[8px] px-2 py-0.5 text-[11px] font-semibold border"
                          style={{
                            backgroundColor: isDone ? '#EAF4DC' : 'rgba(255,255,255,0.65)',
                            borderColor: isDone ? '#A6C479' : 'rgba(255,255,255,0.9)',
                            color: isDone ? '#36541C' : '#53474E',
                          }}
                        >
                          {isDone ? '✓ ' : ''}{t.title}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Real Projects from Study page */}
              <div className="pt-2 border-t border-white/70 text-[12px] text-[#4C4047]">
                <span className="font-bold" style={{ color: role.textColor }}>Your projects: </span>
                {studyProjects.length > 0 ? (
                  <span>{studyProjects.slice(0, 2).map((p) => p.title).join(', ')}</span>
                ) : (
                  <span className="opacity-80">Add projects inside Study → Projects to showcase here.</span>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </motion.section>
  );
}
