import { useEffect, useState, type FormEvent } from 'react';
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
import { TrackIcon } from './TrackIcon';

const STATUS_OPTIONS: readonly TopicStatus[] = [
  'not-started',
  'learning',
  'practising',
  'completed',
];

interface TrackDetailPanelProps {
  track: RoadmapTrackSeed;
  topics: RoadmapTopicSeed[];
  stats: TrackStats;
  searchQuery: string;
  isTrackCustomized: boolean;
  focusTopicId?: string | null;
  onFocusHandled?: () => void;
  getTopicRecord: (topicId: string) => TopicProgressRecord;
  getTopicSubtopics: (topicId: string) => string[];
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
  onUpdateTrackMeta: (trackId: TrackId, patch: { title?: string; themeId?: string }) => void;
  onDeleteTrack: (trackId: TrackId) => void;
  onClose: () => void;
}

export function TrackDetailPanel({
  track,
  topics,
  stats,
  searchQuery,
  isTrackCustomized,
  focusTopicId,
  onFocusHandled,
  getTopicRecord,
  getTopicSubtopics,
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
  onUpdateTrackMeta,
  onDeleteTrack,
  onClose,
}: TrackDetailPanelProps) {
  const [expandedTopicId, setExpandedTopicId] = useState<string | null>(focusTopicId ?? null);
  const [editingTrack, setEditingTrack] = useState(false);
  const [trackTitleDraft, setTrackTitleDraft] = useState(track.title);
  const [confirmDeleteTrack, setConfirmDeleteTrack] = useState(false);
  const [newItemDrafts, setNewItemDrafts] = useState<Record<string, string>>({});
  const [editingItem, setEditingItem] = useState<{ topicId: string; oldLabel: string } | null>(null);
  const [editItemText, setEditItemText] = useState('');

  // Custom topic composer & inline edit/delete states
  const [addTopicOpen, setAddTopicOpen] = useState(false);
  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [newTopicSubs, setNewTopicSubs] = useState('');
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editTopicTitle, setEditTopicTitle] = useState('');
  const [confirmDeleteTopicId, setConfirmDeleteTopicId] = useState<string | null>(null);

  useEffect(() => {
    if (!focusTopicId) return;
    setExpandedTopicId(focusTopicId);
    const id = window.setTimeout(() => {
      document
        .getElementById(`roadmap-topic-${focusTopicId}`)
        ?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      onFocusHandled?.();
    }, 120);
    return () => window.clearTimeout(id);
  }, [focusTopicId, onFocusHandled]);

  const q = searchQuery.trim().toLowerCase();
  const visibleTopics = q
    ? topics.filter((topic) =>
        `${topic.title} ${getTopicSubtopics(topic.id).join(' ')}`.toLowerCase().includes(q),
      )
    : topics;

  const handleAddTopicSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newTopicTitle.trim()) return;
    const starterSubs = newTopicSubs
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const created = onAddCustomTopic({
      trackId: track.id,
      title: newTopicTitle,
      initialSubtopics: starterSubs,
    });
    setNewTopicTitle('');
    setNewTopicSubs('');
    setAddTopicOpen(false);
    if (created) {
      setExpandedTopicId(created.id);
    }
  };

  const commitTopicEdit = (topicId: string) => {
    if (editTopicTitle.trim()) {
      onUpdateTopicMeta(topicId, { title: editTopicTitle });
    }
    setEditingTopicId(null);
  };

  const handleAddItemSubmit = (e: FormEvent, topicId: string) => {
    e.preventDefault();
    const val = newItemDrafts[topicId] ?? '';
    if (!val.trim()) return;
    onAddSubtopic(topicId, val);
    setNewItemDrafts((prev) => ({ ...prev, [topicId]: '' }));
  };

  const commitRename = () => {
    if (!editingItem) return;
    if (editItemText.trim()) {
      onRenameSubtopic(editingItem.topicId, editingItem.oldLabel, editItemText);
    }
    setEditingItem(null);
    setEditItemText('');
  };

  return (
    <motion.div
      id={`track-workspace-${track.id}`}
      key={track.id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-[24px] bg-[#FFFDF8] border-[1.5px] p-5 sm:p-6 space-y-4 font-soft"
      style={{
        borderColor: track.border,
        boxShadow: '0 8px 24px rgba(20, 20, 20, 0.05)',
      }}
    >
      {/* Clean Track Header */}
      <div className="space-y-3 pb-3 border-b border-[#EFE6EA]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-10 h-10 rounded-[13px] flex items-center justify-center shrink-0 border"
              style={{ background: track.surface, borderColor: track.border }}
            >
              <TrackIcon trackId={track.id} color={track.textColor} size={20} />
            </span>
            <div className="min-w-0">
              <h3 className="font-serif-editorial m-0 text-[28px] sm:text-[32px] font-bold leading-none text-[#141414]">
                {track.title}
              </h3>
              <span className="font-pixel text-[12px] font-bold text-[#7A6570] tabular-nums">
                {stats.subtopicsCompleted}/{stats.subtopicsTotal} subtopics · {stats.pct}%
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingTrack((v) => !v);
                setTrackTitleDraft(track.title);
              }}
              aria-label={`Customize ${track.title}`}
              title="Rename or recolor track"
              className="rounded-full bg-[#F7EFF3] hover:bg-[#141414] hover:text-white border-0 w-9 h-9 text-[13px] text-[#5C2241] flex items-center justify-center cursor-pointer transition-colors"
            >
              ✎
            </button>
            {confirmDeleteTrack ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#FCE8EF] border border-[#E5B8CB] px-2.5 py-1 text-[11px] font-bold text-[#7A2150]">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteTrack(false);
                    onDeleteTrack(track.id);
                  }}
                  className="rounded-full bg-[#8A2B63] text-white border-0 px-2 py-0.5 text-[10.5px] font-bold cursor-pointer"
                >
                  Remove
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteTrack(false)}
                  className="bg-transparent border-0 text-[#5C4552] text-[11px] font-bold cursor-pointer px-1"
                >
                  Cancel
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteTrack(true)}
                aria-label={`Remove ${track.title}`}
                title="Remove track"
                className="rounded-full bg-[#F7EFF3] hover:bg-[#FCE6EE] border-0 px-3 h-9 text-[12px] font-bold text-[#8E5B72] hover:text-[#8A2B63] cursor-pointer transition-colors"
              >
                Remove
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close track"
              className="rounded-full bg-[#F7EFF3] hover:bg-[#141414] hover:text-white border-0 w-9 h-9 text-[18px] text-[#5C2241] flex items-center justify-center cursor-pointer transition-colors shrink-0"
            >
              ×
            </button>
          </div>
        </div>

        {editingTrack && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (trackTitleDraft.trim()) {
                onUpdateTrackMeta(track.id, { title: trackTitleDraft });
              }
              setEditingTrack(false);
            }}
            className="rounded-[16px] bg-[#FCF7FA] border border-[#E7D4DF] p-3 flex flex-wrap items-center gap-2.5"
          >
            <input
              type="text"
              autoFocus
              value={trackTitleDraft}
              onChange={(e) => setTrackTitleDraft(e.target.value)}
              className="flex-1 min-w-[160px] rounded-full border border-[#DEC7D4] bg-white px-3.5 py-1.5 text-[13.5px] font-bold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
            />
            <div className="flex items-center gap-1.5" role="group" aria-label="Track color">
              {TRACK_THEMES.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  title={theme.label}
                  onClick={() => onUpdateTrackMeta(track.id, { themeId: theme.id })}
                  className="w-6 h-6 rounded-full cursor-pointer"
                  style={{
                    background: theme.accent,
                    border: track.accent === theme.accent ? '2.5px solid #141414' : '2px solid #FFFFFF',
                  }}
                />
              ))}
            </div>
            <button
              type="submit"
              className="rounded-full bg-[#141414] text-white border-0 px-3.5 py-1.5 text-[12px] font-bold cursor-pointer"
            >
              Save
            </button>
          </form>
        )}

        <div className="h-[7px] w-full rounded-full bg-[#F2EAEF] overflow-hidden">
          <motion.div
            initial={false}
            animate={{ width: `${stats.pct}%` }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="h-full rounded-full"
            style={{ backgroundColor: track.accent }}
          />
        </div>
      </div>

      {/* Connected Milestone List of Topics -> Click to Open Subtopics */}
      {visibleTopics.length === 0 ? (
        <div className="rounded-[16px] border border-dashed border-[#E2CED8] py-8 text-center text-[14px] text-[#7A6670]">
          No topics yet.
        </div>
      ) : (
        <div className="relative pl-6 sm:pl-8 space-y-2.5">
          <span
            aria-hidden="true"
            className="absolute left-[10px] sm:left-[13px] top-4 bottom-4 w-[2.5px] rounded-full"
            style={{ backgroundColor: '#EAE0E5' }}
          />
          <motion.span
            aria-hidden="true"
            initial={false}
            animate={{ height: `${Math.max(0, Math.min(100, stats.pct))}%` }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            className="absolute left-[10px] sm:left-[13px] top-4 w-[2.5px] max-h-[calc(100%-32px)] rounded-full origin-top"
            style={{ backgroundColor: track.accent }}
          />

          {visibleTopics.map((topic, idx) => {
            const rec = getTopicRecord(topic.id);
            const activeSubtopics = getTopicSubtopics(topic.id);
            const isCustomized = Array.isArray(rec.customSubtopics);
            const checkedSubs = (
              Array.isArray(rec.completedSubtopics) ? rec.completedSubtopics : []
            ).filter((s) => activeSubtopics.includes(s));
            const subPct =
              activeSubtopics.length > 0
                ? Math.round((checkedSubs.length / activeSubtopics.length) * 100)
                : 0;

            const isExpanded = expandedTopicId === topic.id;
            const isDone = rec.status === 'completed';
            const isLearning = rec.status === 'learning';
            const isPractising = rec.status === 'practising';

            return (
              <div key={topic.id} id={`roadmap-topic-${topic.id}`} className="relative">
                {/* Node dot */}
                <button
                  type="button"
                  onClick={() => onSetTopicStatus(topic.id, isDone ? 'learning' : 'completed')}
                  aria-label={`Mark ${topic.title} as ${isDone ? 'learning' : 'completed'}`}
                  className="absolute -left-[24px] sm:-left-[32px] top-[14px] w-[22px] h-[22px] sm:w-[26px] sm:h-[26px] rounded-full border-2 flex items-center justify-center cursor-pointer transition-transform hover:scale-110 z-10"
                  style={{
                    backgroundColor: isDone
                      ? '#7C9A51'
                      : isLearning
                        ? '#5A8FD1'
                        : isPractising
                          ? '#E5B04D'
                          : '#FFFFFF',
                    borderColor: isDone
                      ? '#55722B'
                      : isLearning
                        ? '#3B6BA6'
                        : isPractising
                          ? '#C28922'
                          : '#D6C4CE',
                  }}
                >
                  {isDone ? (
                    <svg width={12} height={12} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  ) : isLearning || isPractising ? (
                    <span className="w-2 h-2 rounded-full bg-white" />
                  ) : (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D8C6D0]" />
                  )}
                </button>

                <div
                  className="rounded-[18px] border transition-colors overflow-hidden"
                  style={{
                    backgroundColor: isDone
                      ? '#F4F9EE'
                      : isExpanded
                        ? '#FFFFFF'
                        : '#FFFEFC',
                    borderColor: isExpanded
                      ? track.accent
                      : isDone
                        ? '#BDD39D'
                        : '#ECE1E6',
                  }}
                >
                  {/* Collapsed Topic Row */}
                  <button
                    type="button"
                    onClick={() => setExpandedTopicId((cur) => (cur === topic.id ? null : topic.id))}
                    aria-expanded={isExpanded}
                    className="w-full px-4 py-3.5 bg-transparent border-0 text-left cursor-pointer flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-pixel text-[12px] text-[#9A8792] tabular-nums shrink-0">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span
                        className="text-[15.5px] font-bold leading-snug truncate sm:whitespace-normal"
                        style={{
                          color: isDone ? '#405B21' : '#141414',
                          textDecoration: isDone ? 'line-through' : 'none',
                          textDecorationColor: '#8EA86A',
                        }}
                      >
                        {topic.title}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="hidden sm:flex items-center gap-1.5">
                        <div className="w-[54px] h-[6px] rounded-full bg-[#EFE7EC] overflow-hidden">
                          <motion.div
                            initial={false}
                            animate={{ width: `${subPct}%` }}
                            transition={{ duration: 0.4 }}
                            className="h-full rounded-full"
                            style={{ backgroundColor: isDone ? '#7C9A51' : track.accent }}
                          />
                        </div>
                        <span className="font-pixel text-[11.5px] text-[#7F6B76] tabular-nums w-[28px] text-right">
                          {checkedSubs.length}/{activeSubtopics.length}
                        </span>
                      </div>
                      <span
                        aria-hidden="true"
                        className="text-[#8A7681] text-[15px] transition-transform"
                        style={{ transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
                      >
                        ▾
                      </span>
                    </div>
                  </button>

                  {/* Expanded Subtopics Only */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        className="overflow-hidden border-t border-[#F0E6EB]"
                      >
                        <div className="p-4 space-y-3 bg-[#FCF9FB]">
                          {/* Status pills + compact topic edit/reorder/remove */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Topic status">
                              {STATUS_OPTIONS.map((st) => {
                                const sm = STATUS_META[st];
                                const active = rec.status === st;
                                return (
                                  <button
                                    key={st}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() => onSetTopicStatus(topic.id, st)}
                                    className="rounded-full px-2.5 py-0.5 text-[11.5px] font-bold border cursor-pointer transition-colors"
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
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => onMoveTopic(track.id, topic.id, -1)}
                                aria-label="Move topic up"
                                className="w-7 h-7 rounded-full bg-white hover:bg-[#F5E9F0] disabled:opacity-35 border border-[#E6D6DE] text-[11px] text-[#5C4552] cursor-pointer"
                              >
                                ↑
                              </button>
                              <button
                                type="button"
                                disabled={idx === visibleTopics.length - 1}
                                onClick={() => onMoveTopic(track.id, topic.id, 1)}
                                aria-label="Move topic down"
                                className="w-7 h-7 rounded-full bg-white hover:bg-[#F5E9F0] disabled:opacity-35 border border-[#E6D6DE] text-[11px] text-[#5C4552] cursor-pointer"
                              >
                                ↓
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingTopicId((cur) => (cur === topic.id ? null : topic.id));
                                  setEditTopicTitle(topic.title);
                                }}
                                aria-label={`Rename ${topic.title}`}
                                className="w-7 h-7 rounded-full bg-white hover:bg-[#F5E9F0] border border-[#E6D6DE] text-[11px] text-[#5C4552] cursor-pointer"
                              >
                                ✎
                              </button>
                              {confirmDeleteTopicId === topic.id ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#FCE8EF] border border-[#E5B8CB] px-2 py-0.5 text-[11px] font-bold text-[#7A2150]">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setConfirmDeleteTopicId(null);
                                      setExpandedTopicId(null);
                                      onDeleteTopic(topic.id);
                                    }}
                                    className="rounded-full bg-[#8A2B63] text-white border-0 px-2 py-0.5 text-[10.5px] font-bold cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteTopicId(null)}
                                    className="bg-transparent border-0 text-[#5C4552] text-[11px] font-bold cursor-pointer px-1"
                                  >
                                    Cancel
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteTopicId(topic.id)}
                                  aria-label={`Remove ${topic.title}`}
                                  className="w-7 h-7 rounded-full bg-white hover:bg-[#FCE6EE] border border-[#E6D6DE] text-[13px] text-[#8E5B72] hover:text-[#8A2B63] cursor-pointer"
                                >
                                  ×
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Inline topic rename */}
                          {editingTopicId === topic.id && (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                commitTopicEdit(topic.id);
                              }}
                              className="flex items-center gap-2"
                            >
                              <input
                                type="text"
                                autoFocus
                                value={editTopicTitle}
                                onChange={(e) => setEditTopicTitle(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Escape') setEditingTopicId(null);
                                }}
                                className="flex-1 min-w-0 rounded-full border border-[#D4BAC8] bg-white px-3.5 py-1.5 text-[13.5px] font-bold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                              />
                              <button
                                type="submit"
                                className="rounded-full bg-[#141414] text-white border-0 px-3.5 py-1.5 text-[12px] font-bold cursor-pointer"
                              >
                                Save
                              </button>
                            </form>
                          )}

                          {/* Subtopics Checklist */}
                          <div className="space-y-1">
                            {activeSubtopics.length === 0 ? (
                              <p className="m-0 py-1.5 text-[13px] text-[#8A7681] italic">
                                No subtopics yet — add one below.
                              </p>
                            ) : (
                              activeSubtopics.map((sub, subIdx) => {
                                const checked = checkedSubs.includes(sub);
                                const isEditingThis =
                                  editingItem?.topicId === topic.id && editingItem.oldLabel === sub;

                                return (
                                  <div
                                    key={`${topic.id}-${sub}`}
                                    className="group flex items-center gap-2 rounded-[10px] px-2 py-1.5 transition-colors hover:bg-white"
                                    style={{ backgroundColor: checked ? '#F2F8EA' : 'transparent' }}
                                  >
                                    {isEditingThis ? (
                                      <form
                                        onSubmit={(e) => {
                                          e.preventDefault();
                                          commitRename();
                                        }}
                                        className="flex-1 flex items-center gap-1.5"
                                      >
                                        <input
                                          type="text"
                                          autoFocus
                                          value={editItemText}
                                          onChange={(e) => setEditItemText(e.target.value)}
                                          onKeyDown={(e) => {
                                            if (e.key === 'Escape') {
                                              setEditingItem(null);
                                              setEditItemText('');
                                            }
                                          }}
                                          className="flex-1 min-w-0 rounded-[8px] border border-[#C9B3BF] bg-white px-2.5 py-1 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                                        />
                                        <button
                                          type="submit"
                                          className="rounded-full bg-[#141414] text-white border-0 px-2.5 py-1 text-[11px] font-bold cursor-pointer"
                                        >
                                          Save
                                        </button>
                                      </form>
                                    ) : (
                                      <>
                                        <label className="flex-1 min-w-0 flex items-center gap-2.5 cursor-pointer">
                                          <input
                                            type="checkbox"
                                            checked={checked}
                                            onChange={() => onToggleSubtopic(topic.id, sub)}
                                            className="w-4 h-4 accent-[#7C9A51] rounded cursor-pointer shrink-0"
                                          />
                                          <span
                                            className="text-[14px] font-semibold"
                                            style={{
                                              color: checked ? '#446024' : '#2C2228',
                                              textDecoration: checked ? 'line-through' : 'none',
                                              textDecorationColor: '#90AA6C',
                                            }}
                                          >
                                            {sub}
                                          </span>
                                        </label>

                                        <div className="flex items-center gap-0.5 opacity-60 sm:opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                                          <button
                                            type="button"
                                            disabled={subIdx === 0}
                                            onClick={() => onMoveSubtopic(topic.id, sub, -1)}
                                            aria-label={`Move ${sub} up`}
                                            className="w-6 h-6 rounded-full bg-transparent hover:bg-[#F3E7EE] disabled:opacity-25 border-0 text-[11px] text-[#6B5461] cursor-pointer"
                                          >
                                            ↑
                                          </button>
                                          <button
                                            type="button"
                                            disabled={subIdx === activeSubtopics.length - 1}
                                            onClick={() => onMoveSubtopic(topic.id, sub, 1)}
                                            aria-label={`Move ${sub} down`}
                                            className="w-6 h-6 rounded-full bg-transparent hover:bg-[#F3E7EE] disabled:opacity-25 border-0 text-[11px] text-[#6B5461] cursor-pointer"
                                          >
                                            ↓
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setEditingItem({ topicId: topic.id, oldLabel: sub });
                                              setEditItemText(sub);
                                            }}
                                            aria-label={`Edit ${sub}`}
                                            className="w-6 h-6 rounded-full bg-transparent hover:bg-[#F3E7EE] border-0 text-[11px] text-[#6B5461] cursor-pointer"
                                          >
                                            ✎
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => onRemoveSubtopic(topic.id, sub)}
                                            aria-label={`Delete ${sub}`}
                                            className="w-6 h-6 rounded-full bg-transparent hover:bg-[#FCE4EE] border-0 text-[13px] text-[#8E6B7D] hover:text-[#8A2B63] cursor-pointer"
                                          >
                                            ×
                                          </button>
                                        </div>
                                      </>
                                    )}
                                  </div>
                                );
                              })
                            )}
                          </div>

                          {/* Add subtopic */}
                          <form
                            onSubmit={(e) => handleAddItemSubmit(e, topic.id)}
                            className="flex flex-wrap items-center gap-2 pt-1"
                          >
                            <input
                              type="text"
                              value={newItemDrafts[topic.id] ?? ''}
                              onChange={(e) =>
                                setNewItemDrafts((prev) => ({ ...prev, [topic.id]: e.target.value }))
                              }
                              placeholder="+ Add subtopic..."
                              aria-label={`Add subtopic to ${topic.title}`}
                              className="flex-1 min-w-[150px] rounded-full border border-[#E2D2DC] bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#141414] placeholder:text-[#9D8A95] focus:outline-none focus:border-[#8A2B63]"
                            />
                            <button
                              type="submit"
                              className="rounded-full bg-[#F5E7EE] hover:bg-[#141414] hover:text-white border-0 px-3.5 py-1.5 text-[12px] font-bold text-[#6B2448] cursor-pointer transition-colors"
                            >
                              Add
                            </button>
                            {isCustomized && (
                              <button
                                type="button"
                                onClick={() => onResetSubtopics(topic.id)}
                                className="bg-transparent border-0 text-[11.5px] font-semibold text-[#8E7784] hover:text-[#8A2B63] cursor-pointer underline"
                              >
                                Reset
                              </button>
                            )}
                          </form>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add New Topic */}
      <div className="pt-1 flex flex-col gap-2">
        {!addTopicOpen ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setAddTopicOpen(true)}
              className="flex-1 min-w-[200px] rounded-[16px] border-[1.5px] border-dashed py-2.5 text-[13.5px] font-bold cursor-pointer transition-colors hover:bg-white"
              style={{ borderColor: track.border, color: track.textColor, background: 'rgba(255,255,255,0.55)' }}
            >
              + Add topic
            </button>
            {isTrackCustomized && (
              <button
                type="button"
                onClick={() => onResetTrackTopics(track.id)}
                className="bg-transparent border-0 px-2 text-[12px] font-bold text-[#8A2B63] underline cursor-pointer"
              >
                Restore defaults
              </button>
            )}
          </div>
        ) : (
          <form
            onSubmit={handleAddTopicSubmit}
            className="rounded-[18px] border-[1.5px] p-3.5 space-y-2"
            style={{ background: track.surface, borderColor: track.border }}
          >
            <input
              type="text"
              autoFocus
              required
              value={newTopicTitle}
              onChange={(e) => setNewTopicTitle(e.target.value)}
              placeholder="Topic name..."
              className="w-full rounded-[12px] border border-white bg-white/95 px-3.5 py-2 text-[14px] font-bold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
            />
            <input
              type="text"
              value={newTopicSubs}
              onChange={(e) => setNewTopicSubs(e.target.value)}
              placeholder="Optional subtopics, comma-separated..."
              className="w-full rounded-[12px] border border-white bg-white/95 px-3.5 py-2 text-[13px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setAddTopicOpen(false);
                  setNewTopicTitle('');
                  setNewTopicSubs('');
                }}
                className="rounded-full bg-white/85 border-0 px-4 py-1.5 text-[12px] font-bold text-[#5C4552] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full border-0 px-4 py-1.5 text-[12px] font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: track.accent }}
              >
                Add topic
              </button>
            </div>
          </form>
        )}
      </div>
    </motion.div>
  );
}
