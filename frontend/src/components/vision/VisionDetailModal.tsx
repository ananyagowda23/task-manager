import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { EXPO_EASE } from '../motion/MotionPrimitives';
import { VISION_TINT_STYLES, type VisionCategory, type VisionItem } from '../../types/vision';
import { VisionStickerIcon } from './VisionStickerIcon';

interface VisionDetailModalProps {
  item: VisionItem | null;
  category: VisionCategory | null;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onUpdateProgress: (id: string, pct: number) => void;
  onEdit: (item: VisionItem) => void;
  onDelete: (id: string) => void;
}

export function VisionDetailModal({
  item,
  category,
  onClose,
  onToggleFavorite,
  onUpdateProgress,
  onEdit,
  onDelete,
}: VisionDetailModalProps) {
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setConfirmDelete(false);
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [item, onClose]);

  if (typeof document === 'undefined') return null;

  const tint = item ? VISION_TINT_STYLES[item.tint] : VISION_TINT_STYLES.cream;

  return createPortal(
    <AnimatePresence>
      {item && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[115] bg-[#141414]/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={item.title}
        >
          <motion.div
            onClick={(e) => e.stopPropagation()}
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.3, ease: EXPO_EASE }}
            className="w-full max-w-[600px] max-h-[88vh] overflow-y-auto rounded-[28px] border-[1.5px] overflow-hidden shadow-2xl font-soft"
            style={{ background: tint.bg, borderColor: tint.border }}
          >
            {item.imageDataUrl && (
              <img
                src={item.imageDataUrl}
                alt={item.title}
                className="w-full max-h-[360px] object-cover block"
              />
            )}

            <div className="p-5 sm:p-7 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {category && (
                      <span
                        className="rounded-full bg-white/85 px-2.5 py-0.5 text-[11px] font-bold"
                        style={{ color: category.color }}
                      >
                        {category.label}
                      </span>
                    )}
                    {item.targetDate && (
                      <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-[11.5px] font-bold text-[#5E4A54]">
                        Target:{' '}
                        {new Date(`${item.targetDate}T12:00:00Z`).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    )}
                    {item.sticker !== 'none' && (
                      <VisionStickerIcon sticker={item.sticker} size={18} color={tint.accent} />
                    )}
                  </div>
                  <h2
                    className={`m-0 leading-tight font-bold ${
                      item.layout === 'quote'
                        ? 'font-hand text-[34px] sm:text-[40px]'
                        : 'font-serif-editorial text-[32px] sm:text-[38px]'
                    }`}
                    style={{ color: tint.text }}
                  >
                    {item.title}
                  </h2>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(item.id)}
                    aria-label={item.favorite ? 'Remove favorite' : 'Favorite dream'}
                    className="w-9 h-9 rounded-full bg-white/85 hover:bg-white border-0 flex items-center justify-center text-[17px] cursor-pointer shadow-sm"
                    style={{ color: item.favorite ? '#D64587' : '#8A7681' }}
                  >
                    {item.favorite ? '♥' : '♡'}
                  </button>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Close detail view"
                    className="w-9 h-9 rounded-full bg-white/85 hover:bg-[#141414] hover:text-white border-0 text-[18px] text-[#5C2241] flex items-center justify-center cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              </div>

              {item.description && (
                <p className="m-0 text-[15px] leading-relaxed" style={{ color: tint.text }}>
                  {item.description}
                </p>
              )}

              {item.notes && (
                <div className="rounded-[16px] bg-white/75 border border-white px-4 py-3 text-[13.5px] text-[#3B2E35] whitespace-pre-wrap leading-relaxed">
                  {item.notes}
                </div>
              )}

              {item.trackProgress && (
                <div className="rounded-[16px] bg-white/75 border border-white p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-[12px] font-bold text-[#3D5C1E]">
                    <span>Goal progress</span>
                    <span className="font-pixel text-[14px] tabular-nums">{item.progressPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={item.progressPct}
                    onChange={(e) => onUpdateProgress(item.id, Number(e.target.value))}
                    className="w-full accent-[#7C9A51] cursor-pointer"
                  />
                </div>
              )}

              <div className="pt-3 border-t border-white/70 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onEdit(item);
                  }}
                  className="rounded-full bg-[#141414] hover:bg-[#8A2B63] text-white border-0 px-5 py-2 text-[12.5px] font-bold cursor-pointer transition-colors"
                >
                  Edit dream
                </button>

                {confirmDelete ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-bold text-[#8A2B63]">
                    Remove?
                    <button
                      type="button"
                      onClick={() => {
                        onDelete(item.id);
                        onClose();
                      }}
                      className="rounded-full bg-[#8A2B63] text-white border-0 px-2.5 py-0.5 text-[11px] font-bold cursor-pointer"
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="bg-transparent border-0 text-[#5C4552] text-[11px] font-bold cursor-pointer"
                    >
                      No
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="rounded-full bg-white/80 hover:bg-[#FCE6EE] border-0 px-4 py-2 text-[12.5px] font-bold text-[#8E536E] cursor-pointer"
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
