import { useCallback, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  STATUS_META,
  TRACK_THEMES,
  type RoadmapTopicSeed,
  type RoadmapTrackSeed,
  type TopicProgressRecord,
  type TopicStatus,
  type TrackId,
} from '../../types/study';
import type { TrackStats } from '../../hooks/useStudyStore';
import { TrackDetailPanel } from './TrackDetailPanel';
import { TrackIcon } from './TrackIcon';

interface RoadmapTracksSectionProps {
  tracks: RoadmapTrackSeed[];
  trackById: Record<string, RoadmapTrackSeed>;
  trackStatsById: Record<TrackId, TrackStats>;
  topicsByTrack: Record<TrackId, RoadmapTopicSeed[]>;
  isTracksCustomized: boolean;
  isTrackTopicsCustomized: (trackId: TrackId) => boolean;
  continueLearningTopics: RoadmapTopicSeed[];
  nextRecommendedTopic: RoadmapTopicSeed | null;
  getTopicRecord: (topicId: string) => TopicProgressRecord;
  getTopicSubtopics: (topicId: string) => string[];
  onAddCustomTrack: (input: { title: string; themeId?: string }) => RoadmapTrackSeed | null;
  onUpdateTrackMeta: (trackId: TrackId, patch: { title?: string; themeId?: string }) => void;
  onDeleteTrack: (trackId: TrackId) => void;
  onResetTracks: () => void;
  onSetTopicStatus: (topicId: string, status: TopicStatus) => void;
  onAddCustomTopic: (input: {
    trackId: TrackId;
    title: string;
    estimatedHours?: number;
    description?: string;
    initialSubtopics?: string[];
  }) => RoadmapTopicSeed | null;
  onUpdateTopicMeta: (
    topicId: string,
    patch: { title?: string; description?: string; estimatedHours?: number },
  ) => void;
  onDeleteTopic: (topicId: string) => void;
  onMoveTopic: (trackId: TrackId, topicId: string, direction: -1 | 1) => void;
  onResetTrackTopics: (trackId: TrackId) => void;
  onToggleSubtopic: (topicId: string, subtopic: string) => void;
  onAddSubtopic: (topicId: string, label: string) => void;
  onRenameSubtopic: (topicId: string, oldLabel: string, newLabel: string) => void;
  onRemoveSubtopic: (topicId: string, label: string) => void;
  onMoveSubtopic: (topicId: string, label: string, direction: -1 | 1) => void;
  onResetSubtopics: (topicId: string) => void;
}

export function RoadmapTracksSection({
  tracks,
  trackById,
  trackStatsById,
  topicsByTrack,
  isTracksCustomized,
  isTrackTopicsCustomized,
  continueLearningTopics,
  nextRecommendedTopic,
  getTopicRecord,
  getTopicSubtopics,
  onAddCustomTrack,
  onUpdateTrackMeta,
  onDeleteTrack,
  onResetTracks,
  onSetTopicStatus,
  onAddCustomTopic,
  onUpdateTopicMeta,
  onDeleteTopic,
  onMoveTopic,
  onResetTrackTopics,
  onToggleSubtopic,
  onAddSubtopic,
  onRenameSubtopic,
  onRemoveSubtopic,
  onMoveSubtopic,
  onResetSubtopics,
}: RoadmapTracksSectionProps) {
  const [selectedTrackId, setSelectedTrackId] = useState<TrackId | null>(null);
  const [focusTopicId, setFocusTopicId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [addTrackOpen, setAddTrackOpen] = useState(false);
  const [newTrackTitle, setNewTrackTitle] = useState('');
  const [newTrackTheme, setNewTrackTheme] = useState<string>(TRACK_THEMES[1].id);

  const selectedTrack = selectedTrackId ? trackById[selectedTrackId] ?? null : null;

  const handleCreateTrack = (e: FormEvent) => {
    e.preventDefault();
    if (!newTrackTitle.trim()) return;
    const created = onAddCustomTrack({ title: newTrackTitle, themeId: newTrackTheme });
    setNewTrackTitle('');
    setAddTrackOpen(false);
    if (created) {
      setSelectedTrackId(created.id);
      window.setTimeout(() => {
        document
          .getElementById(`track-workspace-${created.id}`)
          ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 90);
    }
  };

  const handleOpenTrack = (trackId: TrackId) => {
    setFocusTopicId(null);
    setSelectedTrackId((cur) => (cur === trackId ? null : trackId));
    window.setTimeout(() => {
      document
        .getElementById(`track-workspace-${trackId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 90);
  };

  const handleNavigateToTopic = useCallback((trackId: TrackId, topicId: string) => {
    setSelectedTrackId(trackId);
    setFocusTopicId(topicId);
    window.setTimeout(() => {
      document
        .getElementById(`track-workspace-${trackId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 80);
  }, []);

  const clearFocus = useCallback(() => setFocusTopicId(null), []);

  return (
    <section id="study-roadmap" className="space-y-4 font-soft" aria-label="My learning roadmap">
      {/* Header + Search */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-[#6D5461]">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-[#7C9A51]" />
            {tracks.length} learning {tracks.length === 1 ? 'track' : 'tracks'}
          </span>
          <div className="flex flex-wrap items-baseline gap-3">
            <h2 className="font-serif-editorial m-0 mt-0.5 text-[32px] sm:text-[38px] font-bold text-[#141414] leading-[1.04]">
              My learning roadmap
            </h2>
            {isTracksCustomized && (
              <button
                type="button"
                onClick={onResetTracks}
                className="bg-transparent border-0 p-0 text-[12px] font-bold text-[#8A2B63] underline cursor-pointer"
              >
                Restore default tracks
              </button>
            )}
          </div>
        </div>

        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search a topic..."
          aria-label="Search roadmap topics"
          className="w-full sm:w-[230px] rounded-full border-[1.5px] border-[#E4D1DC] bg-[#FFFDF8] px-4 py-2 text-[13.5px] font-semibold text-[#141414] placeholder:text-[#9A8791] focus:outline-none focus:border-[#8A2B63]"
        />
      </div>

      {/* Continue Learning + Next Recommended Topic Spotlight Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5">
        {/* Highlighted Continue Learning */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-7 rounded-[22px] bg-[#FFFDF8] border-[1.5px] border-[#C4D7EE] p-4 sm:p-5 space-y-3"
          style={{ boxShadow: '0 6px 18px rgba(64, 108, 162, 0.06)' }}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#2B5482]">
              <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[#5A8FD1]" />
              Continue learning
            </span>
            <span className="font-pixel text-[12px] font-bold text-[#4A6F99] tabular-nums">
              {continueLearningTopics.length} active
            </span>
          </div>

          {continueLearningTopics.length === 0 ? (
            <p className="m-0 text-[13.5px] text-[#66788C]">
              Open any track below and mark a topic as <strong>Learning</strong> or <strong>Practising</strong> to keep it pinned right here.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {continueLearningTopics.slice(0, 4).map((topic) => {
                const tr = trackById[topic.trackId];
                if (!tr) return null;
                const rec = getTopicRecord(topic.id);
                const subs = getTopicSubtopics(topic.id);
                const done = (rec.completedSubtopics ?? []).filter((s) => subs.includes(s)).length;
                const pct = subs.length > 0 ? Math.round((done / subs.length) * 100) : 0;
                const stMeta = STATUS_META[rec.status];

                return (
                  <button
                    key={topic.id}
                    type="button"
                    onClick={() => handleNavigateToTopic(topic.trackId, topic.id)}
                    className="text-left rounded-[16px] border p-3 space-y-2 cursor-pointer transition-transform hover:-translate-y-[1px]"
                    style={{ background: tr.surface, borderColor: tr.border }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-pixel text-[10.5px] font-bold" style={{ color: tr.textColor }}>
                        {tr.shortTitle}
                      </span>
                      <span
                        className="rounded-full px-2 py-[1px] text-[10px] font-bold border"
                        style={{ backgroundColor: stMeta.bg, borderColor: stMeta.border, color: stMeta.color }}
                      >
                        {stMeta.label}
                      </span>
                    </div>
                    <div className="text-[14px] font-bold text-[#141414] leading-snug line-clamp-1">
                      {topic.title}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-[6px] rounded-full bg-white/80 overflow-hidden">
                        <motion.div
                          initial={false}
                          animate={{ width: `${pct}%` }}
                          transition={{ duration: 0.45 }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: tr.accent }}
                        />
                      </div>
                      <span className="font-pixel text-[11px] font-bold tabular-nums" style={{ color: tr.textColor }}>
                        {done}/{subs.length}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </motion.div>

        {/* Highlighted Next Recommended Topic Card */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.1 }}
          transition={{ duration: 0.34, delay: 0.05, ease: [0.22, 1, 0.36, 1] }}
          className="lg:col-span-5 rounded-[22px] border-[1.5px] border-[#E8C1D6] p-4 sm:p-5 flex flex-col justify-between gap-3"
          style={{
            background: 'linear-gradient(155deg, #FEF2F8 0%, #FFF9EE 100%)',
            boxShadow: '0 6px 18px rgba(138, 43, 99, 0.06)',
          }}
        >
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#842A5B]">
              <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[#E07AB5]" />
              Next recommended topic
            </span>
            {nextRecommendedTopic ? (
              <>
                <h3 className="font-serif-editorial m-0 pt-0.5 text-[26px] font-bold leading-tight text-[#1A1417]">
                  {nextRecommendedTopic.title}
                </h3>
                <p className="m-0 text-[12.5px] font-semibold text-[#6E445A]">
                  {trackById[nextRecommendedTopic.trackId]?.shortTitle} · ~{nextRecommendedTopic.estimatedHours}h · prerequisites ready
                </p>
              </>
            ) : (
              <p className="m-0 text-[14px] font-semibold text-[#5B2E46]">
                Every roadmap topic is complete!
              </p>
            )}
          </div>

          {nextRecommendedTopic && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleNavigateToTopic(nextRecommendedTopic.trackId, nextRecommendedTopic.id)}
                className="rounded-full bg-[#141414] hover:bg-[#8A2B63] text-white border-0 px-4 py-1.5 text-[12px] font-bold cursor-pointer transition-colors"
              >
                Open topic →
              </button>
              <button
                type="button"
                onClick={() => {
                  onSetTopicStatus(nextRecommendedTopic.id, 'learning');
                  handleNavigateToTopic(nextRecommendedTopic.trackId, nextRecommendedTopic.id);
                }}
                className="rounded-full bg-white hover:bg-[#FCE6F1] border border-[#E5C2D5] px-4 py-1.5 text-[12px] font-bold text-[#7A2150] cursor-pointer transition-colors"
              >
                Start learning
              </button>
            </div>
          )}
        </motion.div>
      </div>

      {/* Minimal, Airy Track Cards + Add Track Card */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {tracks.map((track, idx) => {
          const stats = trackStatsById[track.id];
          if (!stats) return null;
          const isSelected = selectedTrackId === track.id;

          const r = 18;
          const c = 2 * Math.PI * r;
          const dashOffset = c * (1 - stats.pct / 100);

          return (
            <motion.button
              key={track.id}
              type="button"
              onClick={() => handleOpenTrack(track.id)}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.3, delay: idx * 0.03, ease: [0.22, 1, 0.36, 1] }}
              whileHover={{ y: -2.5 }}
              aria-expanded={isSelected}
              className="room-card text-left rounded-[22px] border p-4 sm:p-5 flex flex-col justify-between gap-4 cursor-pointer transition-all min-h-[138px]"
              style={{
                background: `linear-gradient(145deg, rgba(255, 255, 255, 0.50) 0%, ${track.accent}30 100%)`,
                borderColor: isSelected ? track.accent : 'rgba(255, 255, 255, 0.78)',
                boxShadow: isSelected
                  ? `0 0 0 2px ${track.accent}55, var(--glass-shadow), var(--glass-highlight)`
                  : 'var(--glass-shadow), var(--glass-highlight)',
              }}
            >
              <div className="flex items-start justify-between gap-3 w-full">
                <span
                  className="w-10 h-10 rounded-[13px] bg-white/80 flex items-center justify-center shrink-0 border border-white"
                  aria-hidden="true"
                >
                  <TrackIcon trackId={track.id} color={track.textColor} size={21} />
                </span>

                <div className="relative w-[44px] h-[44px] shrink-0 flex items-center justify-center">
                  <svg width={44} height={44} viewBox="0 0 44 44" aria-hidden="true">
                    <circle cx={22} cy={22} r={r} fill="rgba(255,255,255,0.72)" stroke="rgba(255,255,255,0.95)" strokeWidth={3.8} />
                    <circle
                      cx={22}
                      cy={22}
                      r={r}
                      fill="none"
                      stroke={track.accent}
                      strokeWidth={3.8}
                      strokeLinecap="round"
                      strokeDasharray={c}
                      strokeDashoffset={dashOffset}
                      transform="rotate(-90 22 22)"
                      style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                    />
                  </svg>
                  <span
                    className="absolute font-pixel text-[11.5px] font-bold tabular-nums"
                    style={{ color: track.textColor }}
                  >
                    {stats.pct}%
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <span className="font-pixel text-[11px] font-bold opacity-70" style={{ color: track.textColor }}>
                  TRACK {track.number}
                </span>
                <h3 className="font-serif-editorial m-0 text-[23px] font-bold leading-[1.08] text-[#141414]">
                  {track.shortTitle}
                </h3>
                <div className="text-[12px] font-semibold tabular-nums" style={{ color: track.textColor }}>
                  {stats.subtopicsCompleted}/{stats.subtopicsTotal} concepts · {stats.completed}/{stats.total} done
                </div>
              </div>
            </motion.button>
          );
        })}

        {/* Add Custom Track Card */}
        {!addTrackOpen ? (
          <motion.button
            type="button"
            onClick={() => setAddTrackOpen(true)}
            whileHover={{ y: -2 }}
            className="rounded-[22px] border-[1.5px] border-dashed border-[#DFC4D3] bg-[#FFFDF8]/70 hover:bg-white p-4 sm:p-5 flex flex-col items-center justify-center gap-2 cursor-pointer transition-colors min-h-[138px] text-[#7D4B66]"
          >
            <span className="w-10 h-10 rounded-full bg-[#FCEBF4] flex items-center justify-center text-[22px] font-light leading-none">
              +
            </span>
            <span className="text-[14px] font-bold">Add track</span>
          </motion.button>
        ) : (
          <form
            onSubmit={handleCreateTrack}
            className="rounded-[22px] border-[1.5px] border-[#DFC4D3] bg-[#FFFDF8] p-4 flex flex-col justify-between gap-2.5 min-h-[138px]"
          >
            <input
              type="text"
              autoFocus
              required
              value={newTrackTitle}
              onChange={(e) => setNewTrackTitle(e.target.value)}
              placeholder="Track name (e.g. Frontend)..."
              className="w-full rounded-[12px] border border-[#E3D1DB] bg-white px-3 py-2 text-[14px] font-bold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
            />
            <div className="flex items-center gap-1.5" role="group" aria-label="Choose pastel color">
              {TRACK_THEMES.map((theme) => {
                const selected = newTrackTheme === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    title={theme.label}
                    aria-label={theme.label}
                    onClick={() => setNewTrackTheme(theme.id)}
                    className="w-6 h-6 rounded-full cursor-pointer transition-transform"
                    style={{
                      background: theme.accent,
                      border: selected ? '2.5px solid #141414' : '2px solid #FFFFFF',
                      transform: selected ? 'scale(1.12)' : 'scale(1)',
                    }}
                  />
                );
              })}
            </div>
            <div className="flex justify-end gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setAddTrackOpen(false);
                  setNewTrackTitle('');
                }}
                className="rounded-full bg-[#F5EDF1] border-0 px-3 py-1 text-[11.5px] font-bold text-[#5C4552] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[#141414] hover:bg-[#8A2B63] border-0 px-3.5 py-1 text-[11.5px] font-bold text-white cursor-pointer"
              >
                Add
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Expandable Connected Milestone Path & Topic Detail View */}
      <AnimatePresence mode="wait">
        {selectedTrack && (
          <TrackDetailPanel
            key={selectedTrack.id}
            track={selectedTrack}
            topics={topicsByTrack[selectedTrack.id] ?? selectedTrack.topics}
            stats={trackStatsById[selectedTrack.id]}
            searchQuery={searchQuery}
            isTrackCustomized={isTrackTopicsCustomized(selectedTrack.id)}
            focusTopicId={focusTopicId}
            onFocusHandled={clearFocus}
            getTopicRecord={getTopicRecord}
            getTopicSubtopics={getTopicSubtopics}
            onSetTopicStatus={onSetTopicStatus}
            onAddCustomTopic={onAddCustomTopic}
            onUpdateTopicMeta={onUpdateTopicMeta}
            onDeleteTopic={onDeleteTopic}
            onMoveTopic={onMoveTopic}
            onResetTrackTopics={onResetTrackTopics}
            onToggleSubtopic={onToggleSubtopic}
            onAddSubtopic={onAddSubtopic}
            onRenameSubtopic={onRenameSubtopic}
            onRemoveSubtopic={onRemoveSubtopic}
            onMoveSubtopic={onMoveSubtopic}
            onUpdateTrackMeta={onUpdateTrackMeta}
            onDeleteTrack={(id) => {
              setSelectedTrackId(null);
              onDeleteTrack(id);
            }}
            onResetSubtopics={onResetSubtopics}
            onClose={() => setSelectedTrackId(null)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
