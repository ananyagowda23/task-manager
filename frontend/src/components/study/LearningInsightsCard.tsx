import { motion } from 'framer-motion';
import type { RoadmapTopicSeed, RoadmapTrackSeed } from '../../types/study';
import type { TrackStats } from '../../hooks/useStudyStore';

interface LearningInsightsCardProps {
  tracks: RoadmapTrackSeed[];
  trackStatsById: Record<string, TrackStats>;
  topicsCompletedLast14Days: { dateStr: string; label: string; isToday: boolean; count: number }[];
  weeklyTotalHours: number;
  currentFocusTopic: RoadmapTopicSeed | null;
  nextMilestone: {
    track: RoadmapTrackSeed;
    stats: TrackStats;
    targetLabel: string;
  } | null;
}

export function LearningInsightsCard({
  tracks,
  trackStatsById,
  topicsCompletedLast14Days,
  weeklyTotalHours,
  currentFocusTopic,
  nextMilestone,
}: LearningInsightsCardProps) {
  const maxDailyCompleted = Math.max(1, ...topicsCompletedLast14Days.map((d) => d.count));
  const total14d = topicsCompletedLast14Days.reduce((s, d) => s + d.count, 0);

  return (
    <motion.section
      id="study-insights"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="room-card rounded-[26px] bg-[#FBF5E6] border-[1.5px] border-[#E7D8BE] p-5 sm:p-6 space-y-5 font-soft"
      style={{ boxShadow: '0 8px 26px rgba(138, 102, 54, 0.06)' }}
      aria-label="Learning progress and motivation"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#7D5E2E]">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#D49A3A]" />
            Learning progress & motivation
          </span>
          <h2 className="font-serif-editorial m-0 mt-0.5 text-[32px] font-bold text-[#1C1610] leading-tight">
            Your growth journal
          </h2>
        </div>
        <span className="rounded-full bg-white/85 border border-[#E4D3B5] px-3 py-1 text-[12.5px] font-bold text-[#6A4C1F] tabular-nums">
          {weeklyTotalHours.toFixed(1)} hrs this week · {total14d} topics (14d)
        </span>
      </div>

      {/* Track-wise Progress + Focus/Milestone */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-[20px] bg-white/88 border border-[#E8DBCA] p-4 sm:p-5 space-y-3">
          <h3 className="m-0 text-[13px] font-bold uppercase tracking-[0.14em] text-[#6B5439]">
            Track-wise progress
          </h3>
          <div className="space-y-3">
            {tracks.map((track) => {
              const st = trackStatsById[track.id];
              if (!st) return null;
              return (
                <div key={track.id} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="font-bold text-[#231B14] truncate">
                      <span className="font-pixel text-[11.5px] mr-1.5 opacity-60">{track.number}</span>
                      {track.shortTitle}
                    </span>
                    <span className="font-pixel text-[13px] font-bold tabular-nums shrink-0" style={{ color: track.textColor }}>
                      {st.completed}/{st.total} · {st.pct}%
                    </span>
                  </div>
                  <div className="h-[8px] w-full rounded-full bg-[#F3ECE1] overflow-hidden">
                    <motion.div
                      initial={false}
                      animate={{ width: `${st.pct}%` }}
                      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                      className="h-full rounded-full"
                      style={{ backgroundColor: track.accent }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col gap-3.5">
          {/* Current focus */}
          <div className="rounded-[20px] bg-[#FCEEF5] border border-[#ECC4D9] p-4 space-y-1">
            <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#7D2B56]">
              Current learning focus
            </span>
            <div className="font-serif-editorial text-[24px] font-bold text-[#3D162B] leading-tight">
              {currentFocusTopic ? currentFocusTopic.title : 'All tracks mastered!'}
            </div>
            <p className="m-0 text-[12.5px] text-[#6E3C56]">
              {currentFocusTopic
                ? 'Keep going at a calm pace.'
                : 'Celebrate your amazing consistency with Mochi!'}
            </p>
          </div>

          {/* Next milestone */}
          <div className="rounded-[20px] bg-[#EFF5E4] border border-[#C6D5AE] p-4 space-y-1.5">
            <span className="block text-[11px] font-bold uppercase tracking-[0.16em] text-[#455F24]">
              Next milestone
            </span>
            <div className="text-[16px] font-bold text-[#253813]">
              {nextMilestone ? nextMilestone.targetLabel : 'All capstone projects unlocked!'}
            </div>
            {nextMilestone && (
              <p className="m-0 text-[12.5px] text-[#4B632D]">
                {nextMilestone.track.title}: {nextMilestone.stats.completed}/{nextMilestone.stats.total} topics done.
              </p>
            )}
          </div>

          {/* Topics completed over last 14 days */}
          <div className="rounded-[20px] bg-white/88 border border-[#E8DBCA] p-4 space-y-2.5 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6B5439]">
                Topics completed (14 days)
              </span>
              <span className="font-pixel text-[12.5px] font-bold text-[#6B5439] tabular-nums">
                {total14d} total
              </span>
            </div>
            <div className="grid grid-cols-[repeat(14,minmax(0,1fr))] gap-1 items-end h-[46px]">
              {topicsCompletedLast14Days.map((day) => {
                const hPct = day.count > 0 ? Math.max(22, Math.round((day.count / maxDailyCompleted) * 100)) : 12;
                return (
                  <div
                    key={day.dateStr}
                    title={`${day.dateStr}: ${day.count} completed`}
                    className="h-full flex items-end justify-center"
                  >
                    <div
                      className="w-full rounded-[4px]"
                      style={{
                        height: `${hPct}%`,
                        backgroundColor:
                          day.count > 0
                            ? day.isToday
                              ? '#8A2B63'
                              : '#9BAE64'
                            : '#EFE6D7',
                      }}
                    />
                  </div>
                );
              })}
            </div>
            {total14d === 0 && (
              <p className="m-0 text-[12px] text-[#85725C]">
                Check off any roadmap topic to see your completion rhythm grow here.
              </p>
            )}
          </div>
        </div>
      </div>
    </motion.section>
  );
}
