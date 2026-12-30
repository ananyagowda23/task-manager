import { useState } from 'react';
import { motion } from 'framer-motion';
import type { EveningTask } from '../types/routines';
import { formatPrettyDateIST, formatRepeatLabel, getTodayIST } from '../utils/dateIST';
import { CuteSticker } from './CuteSticker';

interface TonightCardProps {
  activeDate?: string;
  tasks: EveningTask[];
  completedIds: Set<string>;
  stats: { total: number; completed: number; pending: number; upcoming: number };
  onToggleComplete: (taskId: string) => void;
  onToggleReminder: (taskId: string) => void;
  onAddClick: () => void;
  onEditClick: (task: EveningTask) => void;
  onReorder: (fromId: string, toId: string) => void;
  onStickerClick: (message: string) => void;
}

export function TonightCard({
  activeDate,
  tasks,
  completedIds,
  stats,
  onToggleComplete,
  onToggleReminder,
  onAddClick,
  onEditClick,
  onReorder,
  onStickerClick,
}: TonightCardProps) {
  const [dragId, setDragId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const targetDate = activeDate ?? getTodayIST();
  const isEditingPast = targetDate !== getTodayIST();

  return (
    <motion.section
      className="room-tonight-card room-card"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="m-0 text-[17px] font-semibold text-[#141414]">
            {isEditingPast ? `${formatPrettyDateIST(targetDate)} night` : 'Tonight'}
          </h2>
          <span className="font-pixel text-[12px] rounded-[99px] px-2 py-[1px] bg-white/60 text-[#141414] whitespace-nowrap border border-white/80">
            {stats.completed}/{stats.total}
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onAddClick}
            aria-label="Add evening task"
            title="Add evening task"
            className="w-7 h-7 rounded-full bg-[#141414] text-white border-0 text-[16px] leading-none flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
          >
            +
          </button>
          <CuteSticker
            kind="moon"
            angle={8}
            label="Tap moon sticker"
            onActivate={() => onStickerClick('Good night — rest well.')}
          />
        </div>
      </div>

      {stats.total > 0 && (
        <div className="text-[12px] text-[#3B2933]/80 -mt-1">
          {stats.pending === 0
            ? isEditingPast
              ? `All done for ${formatPrettyDateIST(targetDate)}.`
              : 'All evening tasks done.'
            : isEditingPast
              ? `${stats.pending} left for ${formatPrettyDateIST(targetDate)}`
              : `${stats.pending} left tonight`}
        </div>
      )}

      {tasks.length === 0 ? (
        <div className="rounded-[12px] bg-white/50 border border-white/75 p-3 text-[13px] text-[#3B2933]/80 text-center">
          No tasks for tonight. Select + to add one.
        </div>
      ) : (
        tasks.map((task) => {
          const isDone = completedIds.has(task.id);
          const isDragOver = dragOverId === task.id && dragId !== task.id;

          return (
            <div
              key={task.id}
              draggable
              onDragStart={(e) => {
                setDragId(task.id);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', task.id);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverId !== task.id) setDragOverId(task.id);
              }}
              onDragLeave={() => {
                if (dragOverId === task.id) setDragOverId(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                const sourceId = dragId || e.dataTransfer.getData('text/plain');
                if (sourceId && sourceId !== task.id) {
                  onReorder(sourceId, task.id);
                }
                setDragId(null);
                setDragOverId(null);
              }}
              onDragEnd={() => {
                setDragId(null);
                setDragOverId(null);
              }}
              className="group rounded-[12px] p-[10px] pl-[12px] text-[14px] text-[#141414] flex items-start justify-between gap-2 transition-transform duration-150 hover:translate-x-[2px]"
              style={{
                background: task.color,
                opacity: isDone ? 0.72 : dragId === task.id ? 0.55 : 1,
                outline: isDragOver ? '2px dashed #8a2b63' : undefined,
              }}
              title={
                task.description
                  ? `${task.description} (${formatRepeatLabel(task.repeatDays)})`
                  : formatRepeatLabel(task.repeatDays)
              }
            >
              <button
                type="button"
                onClick={() => onToggleComplete(task.id)}
                aria-pressed={isDone}
                className="flex-1 min-w-0 text-left bg-transparent border-0 p-0 flex items-start gap-2"
              >
                <motion.span
                  key={isDone ? 'checked' : 'open'}
                  initial={{ scale: 0.7 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 480, damping: 20 }}
                  aria-hidden="true"
                  className="inline-flex w-[16px] h-[16px] mt-[2px] shrink-0 rounded-full border border-[#141414] items-center justify-center text-[10px]"
                  style={{
                    background: isDone ? '#141414' : 'rgba(255,255,255,0.65)',
                    color: '#fff',
                  }}
                >
                  {isDone ? '✓' : ''}
                </motion.span>
                <span className="min-w-0 leading-[1.35]">
                  <span className={isDone ? 'line-through decoration-[#141414]/60' : ''}>
                    {task.title}
                  </span>
                  {!isDone && !task.reminderEnabled && (
                    <span className="block text-[11px] text-[#141414]/65">
                      reminder muted
                    </span>
                  )}
                </span>
              </button>

              <div className="flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleReminder(task.id)}
                  aria-label={
                    task.reminderEnabled
                      ? `Disable reminder for ${task.title}`
                      : `Enable reminder for ${task.title}`
                  }
                  aria-pressed={task.reminderEnabled}
                  title={task.reminderEnabled ? 'Reminder on (click to mute)' : 'Reminder off'}
                  className="w-6 h-6 rounded-full bg-white/55 hover:bg-white border-0 flex items-center justify-center transition-colors"
                >
                  <svg width={12} height={12} viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0"
                      fill="none"
                      stroke="#141414"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity={task.reminderEnabled ? 1 : 0.35}
                    />
                    {!task.reminderEnabled && (
                      <line x1={3} y1={3} x2={21} y2={21} stroke="#8a2b63" strokeWidth={2.2} />
                    )}
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => onEditClick(task)}
                  aria-label={`Edit ${task.title}`}
                  title={`Edit ${task.title}`}
                  className="w-6 h-6 rounded-full bg-white/55 hover:bg-white border-0 text-[11px] flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                >
                  ✎
                </button>
              </div>
            </div>
          );
        })
      )}
    </motion.section>
  );
}
