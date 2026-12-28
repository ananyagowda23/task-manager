import { useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { DailyStudyGoal, RoadmapTopicSeed, RoadmapTrackSeed, TrackId } from '../../types/study';

interface TodaysStudyPlanCardProps {
  goals: DailyStudyGoal[];
  stats: { total: number; completed: number; pct: number };
  tracks: RoadmapTrackSeed[];
  trackById: Record<string, RoadmapTrackSeed>;
  topicsByTrack: Record<TrackId, RoadmapTopicSeed[]>;
  allActiveTopics: RoadmapTopicSeed[];
  dailyTargetMinutes: number;
  todayMinutesLogged: number;
  onSetDailyTargetMinutes: (minutes: number) => void;
  onAddGoal: (input: { title: string; linkedTopicId?: string | null; syncToRoadmap?: boolean }) => void;
  onToggleGoal: (goalId: string) => void;
  onToggleGoalSync: (goalId: string) => void;
  onRemoveGoal: (goalId: string) => void;
  onReorderGoals: (sourceId: string, targetId: string) => void;
  onMoveGoal: (goalId: string, direction: -1 | 1) => void;
  onAddSubtask: (goalId: string, title: string) => void;
  onToggleSubtask: (goalId: string, subtaskId: string) => void;
  onRemoveSubtask: (goalId: string, subtaskId: string) => void;
}

const TARGET_PRESETS = [45, 60, 90, 120, 180] as const;

export function TodaysStudyPlanCard({
  goals,
  stats,
  tracks,
  trackById,
  topicsByTrack,
  allActiveTopics,
  dailyTargetMinutes,
  todayMinutesLogged,
  onSetDailyTargetMinutes,
  onAddGoal,
  onToggleGoal,
  onToggleGoalSync,
  onRemoveGoal,
  onReorderGoals,
  onMoveGoal,
  onAddSubtask,
  onToggleSubtask,
  onRemoveSubtask,
}: TodaysStudyPlanCardProps) {
  const [titleDraft, setTitleDraft] = useState('');
  const [selectedTopicId, setSelectedTopicId] = useState('');
  const [syncToRoadmap, setSyncToRoadmap] = useState(true);
  const [expandedGoalId, setExpandedGoalId] = useState<string | null>(null);
  const [subtaskDrafts, setSubtaskDrafts] = useState<Record<string, string>>({});
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    const picked = allActiveTopics.find((t) => t.id === selectedTopicId);
    const finalTitle = titleDraft.trim() || picked?.title || '';
    if (!finalTitle) return;
    onAddGoal({
      title: finalTitle,
      linkedTopicId: picked ? picked.id : null,
      syncToRoadmap: Boolean(picked && syncToRoadmap),
    });
    setTitleDraft('');
    setSelectedTopicId('');
  };

  const handleSubtaskSubmit = (e: FormEvent, goalId: string) => {
    e.preventDefault();
    const val = subtaskDrafts[goalId] ?? '';
    if (!val.trim()) return;
    onAddSubtask(goalId, val);
    setSubtaskDrafts((prev) => ({ ...prev, [goalId]: '' }));
  };

  const targetPct = dailyTargetMinutes > 0 ? Math.min(100, Math.round((todayMinutesLogged / dailyTargetMinutes) * 100)) : 0;

  return (
    <motion.section
      id="study-plan"
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className="room-card rounded-[26px] bg-[#FFFDF8] border-[1.5px] border-[#E8CEDC] p-5 sm:p-6 space-y-5 font-soft"
      style={{ boxShadow: '0 8px 26px rgba(138, 43, 99, 0.05)' }}
      aria-label="Today's study plan"
    >
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#7D2B56]">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#E07AB5]" />
            Daily learning studio
          </span>
          <h2 className="font-serif-editorial m-0 mt-0.5 text-[32px] font-bold leading-tight text-[#141414]">
            Today’s study plan
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#FCEBF4] border border-[#EBC2D9] px-3 py-1 text-[12.5px] font-bold text-[#7A2150] tabular-nums">
            {stats.completed}/{stats.total} goals · {stats.pct}%
          </span>
          <span className="rounded-full bg-[#EEF5FD] border border-[#C2D5EE] px-3 py-1 text-[12.5px] font-bold text-[#244A75] tabular-nums">
            {todayMinutesLogged} / {dailyTargetMinutes} min ({targetPct}%)
          </span>
        </div>
      </div>

      {/* Daily target preset selector + Plan progress bar */}
      <div className="rounded-[18px] bg-[#FBF4F7] border border-[#EDD8E4] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] font-bold uppercase tracking-[0.14em] text-[#6E4F60]">
            Daily focus target
          </span>
          <div className="flex flex-wrap gap-1.5">
            {TARGET_PRESETS.map((mins) => {
              const active = dailyTargetMinutes === mins;
              return (
                <button
                  key={mins}
                  type="button"
                  onClick={() => onSetDailyTargetMinutes(mins)}
                  className="rounded-full px-2.5 py-0.5 text-[12px] font-bold border cursor-pointer tabular-nums transition-colors"
                  style={{
                    backgroundColor: active ? '#141414' : '#FFFFFF',
                    borderColor: active ? '#141414' : '#E2CBD7',
                    color: active ? '#FFFFFF' : '#5E4251',
                  }}
                >
                  {mins >= 60 ? `${mins / 60}h` : `${mins}m`}
                </button>
              );
            })}
          </div>
        </div>
        <div className="h-[10px] w-full rounded-full bg-white overflow-hidden">
          <motion.div
            initial={false}
            animate={{ width: `${stats.pct}%` }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, #F5B8DA 0%, #D96AA2 55%, #9BAE64 100%)' }}
          />
        </div>
      </div>

      {/* Add goal form (link any roadmap topic OR write custom goal) */}
      <form onSubmit={handleAddSubmit} className="rounded-[18px] bg-[#FAF7F2] border border-[#EAE0D2] p-3.5 space-y-2.5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <input
            type="text"
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            placeholder="Write a learning goal for today..."
            className="md:col-span-5 rounded-[14px] border border-[#E0D3C0] bg-white px-3.5 py-2 text-[14px] font-semibold text-[#141414] placeholder:text-[#A1917F] focus:outline-none focus:border-[#8A2B63]"
          />
          <select
            value={selectedTopicId}
            onChange={(e) => {
              const val = e.target.value;
              setSelectedTopicId(val);
              if (val && !titleDraft.trim()) {
                const t = allActiveTopics.find((item) => item.id === val);
                if (t) setTitleDraft(t.title);
              }
            }}
            aria-label="Link roadmap topic"
            className="md:col-span-5 rounded-[14px] border border-[#E0D3C0] bg-white px-3 py-2 text-[13.5px] font-semibold text-[#2E251B] focus:outline-none focus:border-[#8A2B63]"
          >
            <option value="">Optional: link a roadmap topic...</option>
            {tracks.map((track) => (
              <optgroup key={track.id} label={`${track.number} · ${track.title}`}>
                {(topicsByTrack[track.id] ?? track.topics).map((topic) => (
                  <option key={topic.id} value={topic.id}>
                    {topic.title} (~{topic.estimatedHours}h)
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <button
            type="submit"
            className="md:col-span-2 rounded-[14px] bg-[#141414] hover:bg-[#8A2B63] text-white border-0 px-4 py-2 text-[13px] font-bold cursor-pointer transition-colors"
          >
            + Add
          </button>
        </div>

        {selectedTopicId && (
          <label className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-[#5C4936] cursor-pointer">
            <input
              type="checkbox"
              checked={syncToRoadmap}
              onChange={(e) => setSyncToRoadmap(e.target.checked)}
              className="accent-[#8A2B63] w-4 h-4"
            />
            Mark the linked roadmap topic completed when I check this off
          </label>
        )}
      </form>

      {/* Goals list (native HTML5 drag-and-drop on plain <div>) */}
      {goals.length === 0 ? (
        <div className="rounded-[18px] border border-dashed border-[#E4CBD8] bg-[#FCF7FA] px-5 py-7 text-center space-y-1">
          <p className="m-0 font-serif-editorial text-[24px] font-bold text-[#6E3654]">
            A calm blank page
          </p>
          <p className="m-0 text-[13.5px] text-[#7D6070]">
            Add a goal above, or tap <strong>+ Add to today’s plan</strong> on any topic in the roadmap tracks.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {goals.map((goal, idx) => {
            const track = goal.linkedTrackId ? trackById[goal.linkedTrackId] : null;
            const isExpanded = expandedGoalId === goal.id;
            const isDragging = draggedId === goal.id;
            const isDragOver = dragOverId === goal.id && draggedId !== goal.id;
            const doneSubs = goal.subtasks.filter((s) => s.completed).length;

            return (
              <div
                key={goal.id}
                draggable
                onDragStart={(e) => {
                  setDraggedId(goal.id);
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', goal.id);
                }}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverId(goal.id);
                }}
                onDragLeave={() => {
                  if (dragOverId === goal.id) setDragOverId(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const sourceId = e.dataTransfer.getData('text/plain') || draggedId;
                  if (sourceId && sourceId !== goal.id) {
                    onReorderGoals(sourceId, goal.id);
                  }
                  setDraggedId(null);
                  setDragOverId(null);
                }}
                onDragEnd={() => {
                  setDraggedId(null);
                  setDragOverId(null);
                }}
                className="rounded-[18px] border transition-colors overflow-hidden"
                style={{
                  opacity: isDragging ? 0.55 : 1,
                  backgroundColor: goal.completed ? '#F4F9EE' : '#FFFFFF',
                  borderColor: isDragOver
                    ? '#8A2B63'
                    : goal.completed
                      ? '#BDD39D'
                      : '#E8DCE2',
                }}
              >
                <div className="p-3.5 sm:px-4 flex items-center gap-3">
                  {/* Drag handle */}
                  <span
                    title="Drag to reorder"
                    aria-hidden="true"
                    className="text-[#BCAAB4] hover:text-[#6E5663] cursor-grab select-none text-[15px] leading-none shrink-0"
                  >
                    ⋮⋮
                  </span>

                  {/* Completion Checkbox */}
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.88 }}
                    onClick={() => onToggleGoal(goal.id)}
                    aria-label={goal.completed ? `Undo ${goal.title}` : `Complete ${goal.title}`}
                    className="w-[24px] h-[24px] rounded-[8px] border-2 shrink-0 flex items-center justify-center cursor-pointer transition-colors"
                    style={{
                      backgroundColor: goal.completed ? '#7C9A51' : '#FFFFFF',
                      borderColor: goal.completed ? '#5E7C33' : '#D9BACB',
                    }}
                  >
                    {goal.completed && (
                      <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    )}
                  </motion.button>

                  {/* Title & tags */}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="text-[15px] font-bold"
                        style={{
                          color: goal.completed ? '#486228' : '#141414',
                          textDecoration: goal.completed ? 'line-through' : 'none',
                        }}
                      >
                        {goal.title}
                      </span>
                      {track && (
                        <span
                          className="rounded-full px-2 py-[1px] text-[11px] font-bold"
                          style={{ background: track.surface, color: track.textColor, border: `1px solid ${track.border}` }}
                        >
                          {track.number} · {track.shortTitle}
                        </span>
                      )}
                      {goal.subtasks.length > 0 && (
                        <span className="text-[11.5px] font-semibold text-[#7A6671] tabular-nums">
                          {doneSubs}/{goal.subtasks.length} subtasks
                        </span>
                      )}
                    </div>

                    {goal.linkedTopicId && (
                      <button
                        type="button"
                        onClick={() => onToggleGoalSync(goal.id)}
                        className="mt-1 bg-transparent border-0 p-0 text-[11.5px] font-semibold cursor-pointer"
                        style={{ color: goal.syncToRoadmap ? '#4D6D26' : '#85737C' }}
                      >
                        {goal.syncToRoadmap
                          ? '● Syncs completion to roadmap topic'
                          : '○ Standalone goal (won’t mark topic done)'}
                      </button>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveGoal(goal.id, -1)}
                      aria-label="Move goal up"
                      className="w-7 h-7 rounded-full bg-[#F8F1F5] hover:bg-[#EEDAE4] disabled:opacity-35 border-0 text-[12px] cursor-pointer"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={idx === goals.length - 1}
                      onClick={() => onMoveGoal(goal.id, 1)}
                      aria-label="Move goal down"
                      className="w-7 h-7 rounded-full bg-[#F8F1F5] hover:bg-[#EEDAE4] disabled:opacity-35 border-0 text-[12px] cursor-pointer"
                    >
                      ↓
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedGoalId((cur) => (cur === goal.id ? null : goal.id))}
                      aria-expanded={isExpanded}
                      className="rounded-full bg-[#F5EDF1] hover:bg-[#EAD7E1] border-0 px-2.5 py-1 text-[11.5px] font-bold text-[#5C3F4E] cursor-pointer"
                    >
                      Subtasks
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveGoal(goal.id)}
                      aria-label={`Remove ${goal.title}`}
                      className="w-7 h-7 rounded-full bg-transparent hover:bg-[#FCE6EE] border-0 text-[#8F6778] hover:text-[#8A2B63] text-[15px] cursor-pointer"
                    >
                      ×
                    </button>
                  </div>
                </div>

                {/* Expandable Subtasks */}
                <AnimatePresence initial={false}>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2 }}
                      className="overflow-hidden border-t border-[#EFE5EA] bg-[#FCF9FB]"
                    >
                      <div className="px-5 py-3 space-y-2">
                        {goal.subtasks.map((sub) => (
                          <div key={sub.id} className="flex items-center justify-between gap-2 text-[13px]">
                            <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#3C2F36]">
                              <input
                                type="checkbox"
                                checked={sub.completed}
                                onChange={() => onToggleSubtask(goal.id, sub.id)}
                                className="accent-[#7C9A51] w-3.5 h-3.5"
                              />
                              <span style={{ textDecoration: sub.completed ? 'line-through' : 'none', opacity: sub.completed ? 0.65 : 1 }}>
                                {sub.title}
                              </span>
                            </label>
                            <button
                              type="button"
                              onClick={() => onRemoveSubtask(goal.id, sub.id)}
                              className="bg-transparent border-0 text-[#9A7D8B] hover:text-[#8A2B63] cursor-pointer text-[14px]"
                              aria-label={`Remove subtask ${sub.title}`}
                            >
                              ×
                            </button>
                          </div>
                        ))}
                        <form onSubmit={(e) => handleSubtaskSubmit(e, goal.id)} className="flex gap-2 pt-1">
                          <input
                            type="text"
                            value={subtaskDrafts[goal.id] ?? ''}
                            onChange={(e) =>
                              setSubtaskDrafts((prev) => ({ ...prev, [goal.id]: e.target.value }))
                            }
                            placeholder="Add a tiny subtask..."
                            className="flex-1 min-w-0 rounded-full border border-[#E5D3DD] bg-white px-3 py-1 text-[12.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                          />
                          <button
                            type="submit"
                            className="rounded-full bg-[#FCE6F1] hover:bg-[#F5CCE0] border-0 px-3 py-1 text-[12px] font-bold text-[#7A2150] cursor-pointer"
                          >
                            Add
                          </button>
                        </form>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}
    </motion.section>
  );
}
