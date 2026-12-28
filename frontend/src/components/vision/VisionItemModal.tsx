import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { EXPO_EASE } from '../motion/MotionPrimitives';
import {
  VISION_TINT_STYLES,
  type VisionCardLayout,
  type VisionCardTint,
  type VisionCategory,
  type VisionItem,
  type VisionSticker,
} from '../../types/vision';
import { compressImageFile, type VisionItemDraft } from '../../hooks/useVisionBoard';
import { VisionStickerIcon } from './VisionStickerIcon';

interface VisionItemModalProps {
  open: boolean;
  editingItem: VisionItem | null;
  categories: VisionCategory[];
  defaultCategoryId: string;
  onClose: () => void;
  onSave: (draft: VisionItemDraft) => void;
}

const STICKERS: readonly VisionSticker[] = ['none', 'star', 'flower', 'heart', 'sparkle', 'moon'];
const LAYOUTS: { id: VisionCardLayout; label: string }[] = [
  { id: 'standard', label: 'Standard' },
  { id: 'tall', label: 'Tall' },
  { id: 'quote', label: 'Quote' },
  { id: 'wide', label: 'Feature' },
];

export function VisionItemModal({
  open,
  editingItem,
  categories,
  defaultCategoryId,
  onClose,
  onSave,
}: VisionItemModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState(defaultCategoryId);
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [targetDate, setTargetDate] = useState('');
  const [notes, setNotes] = useState('');
  const [layout, setLayout] = useState<VisionCardLayout>('standard');
  const [tint, setTint] = useState<VisionCardTint>('cream');
  const [sticker, setSticker] = useState<VisionSticker>('sparkle');
  const [trackProgress, setTrackProgress] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setUploadError(null);
    if (editingItem) {
      setTitle(editingItem.title);
      setDescription(editingItem.description);
      setCategoryId(editingItem.categoryId);
      setImageDataUrl(editingItem.imageDataUrl);
      setTargetDate(editingItem.targetDate);
      setNotes(editingItem.notes);
      setLayout(editingItem.layout);
      setTint(editingItem.tint);
      setSticker(editingItem.sticker);
      setTrackProgress(editingItem.trackProgress);
      setProgressPct(editingItem.progressPct);
    } else {
      setTitle('');
      setDescription('');
      setCategoryId(defaultCategoryId || categories[0]?.id || 'own-dreams');
      setImageDataUrl(null);
      setTargetDate('');
      setNotes('');
      setLayout('standard');
      setTint('cream');
      setSticker('sparkle');
      setTrackProgress(false);
      setProgressPct(0);
    }
  }, [categories, defaultCategoryId, editingItem, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, open]);

  if (typeof document === 'undefined') return null;

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const compressed = await compressImageFile(file, 900);
      setImageDataUrl(compressed);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !imageDataUrl) return;
    onSave({
      title: title.trim() || 'Little dream',
      description,
      categoryId,
      imageDataUrl,
      targetDate,
      notes,
      layout,
      tint,
      sticker,
      trackProgress,
      progressPct,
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
          onClick={onClose}
          className="fixed inset-0 z-[115] bg-[#141414]/45 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingItem ? 'Edit vision board item' : 'Add a new dream'}
        >
          <motion.form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSubmit}
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: EXPO_EASE }}
            className="w-full max-w-[580px] max-h-[88vh] overflow-y-auto rounded-[28px] bg-[#FFFDF8] border-[1.5px] border-[#E8CEE0] p-5 sm:p-6 space-y-4 font-soft shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EFE4EA]">
              <h2 className="font-serif-editorial m-0 text-[30px] font-bold text-[#141414] leading-none">
                {editingItem ? 'Edit dream' : 'Add a little dream'}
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

            {/* Device Image Upload & Live Preview */}
            <div className="space-y-2">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              {imageDataUrl ? (
                <div className="relative rounded-[18px] overflow-hidden border border-[#E6D6DE] bg-[#FAF4F7]">
                  <img
                    src={imageDataUrl}
                    alt="Uploaded dream preview"
                    className="w-full max-h-[220px] object-cover block"
                  />
                  <div className="absolute top-2.5 right-2.5 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => fileRef.current?.click()}
                      className="rounded-full bg-white/90 hover:bg-white border-0 px-3 py-1 text-[11.5px] font-bold text-[#141414] cursor-pointer shadow-sm"
                    >
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={() => setImageDataUrl(null)}
                      className="rounded-full bg-[#141414]/80 hover:bg-[#8A2B63] border-0 px-3 py-1 text-[11.5px] font-bold text-white cursor-pointer"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="w-full rounded-[18px] border-[1.5px] border-dashed border-[#DFC2D3] bg-[#FCF6F9] hover:bg-[#F8ECF2] py-5 px-4 text-center cursor-pointer transition-colors"
                >
                  <span className="block text-[14px] font-bold text-[#6E3050]">
                    {uploading ? 'Optimizing image...' : '+ Upload a photo from your device (optional)'}
                  </span>
                  <span className="block text-[12px] text-[#8E6A7D] mt-0.5">
                    Safely compressed locally for quick loading
                  </span>
                </button>
              )}
              {uploadError && (
                <p className="m-0 text-[12px] font-semibold text-[#9E2850]">{uploadError}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1 sm:col-span-2">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6D5461]">
                  Title or affirmation *
                </span>
                <input
                  type="text"
                  required={!imageDataUrl}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Cozy sunlit apartment, First tech internship..."
                  className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3.5 py-2 text-[14px] font-bold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6D5461]">
                  Category
                </span>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3 py-2 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6D5461]">
                  Target date (optional)
                </span>
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3 py-2 text-[13.5px] font-semibold text-[#141414] focus:outline-none focus:border-[#8A2B63]"
                />
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6D5461]">
                Short description
              </span>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="A sweet line about what this dream feels like..."
                className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#141414] resize-none focus:outline-none focus:border-[#8A2B63]"
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#6D5461]">
                Personal notes (optional)
              </span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Little steps, inspiration, or memories..."
                className="w-full rounded-[12px] border border-[#E2CED8] bg-white px-3.5 py-2 text-[13px] font-semibold text-[#141414] resize-y focus:outline-none focus:border-[#8A2B63]"
              />
            </label>

            {/* Card Style Controls: Pastel Tint, Layout, Sticker */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="space-y-1.5">
                <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#6D5461]">
                  Card tint
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(VISION_TINT_STYLES) as VisionCardTint[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      title={VISION_TINT_STYLES[t].label}
                      onClick={() => setTint(t)}
                      className="w-6 h-6 rounded-full cursor-pointer"
                      style={{
                        background: VISION_TINT_STYLES[t].accent,
                        border: tint === t ? '2.5px solid #141414' : '2px solid #FFFFFF',
                      }}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#6D5461]">
                  Card style
                </span>
                <select
                  value={layout}
                  onChange={(e) => setLayout(e.target.value as VisionCardLayout)}
                  className="w-full rounded-[10px] border border-[#E2CED8] bg-white px-2.5 py-1.5 text-[12.5px] font-semibold text-[#141414]"
                >
                  {LAYOUTS.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <span className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#6D5461]">
                  Sticker
                </span>
                <div className="flex flex-wrap gap-1">
                  {STICKERS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSticker(s)}
                      aria-label={`Sticker ${s}`}
                      className="w-7 h-7 rounded-full border flex items-center justify-center cursor-pointer"
                      style={{
                        backgroundColor: sticker === s ? '#FCE6F1' : '#FFFFFF',
                        borderColor: sticker === s ? '#8A2B63' : '#E2CED8',
                      }}
                    >
                      {s === 'none' ? (
                        <span className="text-[10px] text-[#9A8792]">–</span>
                      ) : (
                        <VisionStickerIcon sticker={s} size={15} />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Optional progress tracking */}
            <div className="rounded-[14px] bg-[#FBF4F7] border border-[#EDD8E4] px-3.5 py-2.5 space-y-2">
              <label className="flex items-center gap-2 text-[13px] font-bold text-[#5C3147] cursor-pointer">
                <input
                  type="checkbox"
                  checked={trackProgress}
                  onChange={(e) => setTrackProgress(e.target.checked)}
                  className="accent-[#7C9A51] w-4 h-4"
                />
                Show optional progress bar for this goal
              </label>
              {trackProgress && (
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={progressPct}
                    onChange={(e) => setProgressPct(Number(e.target.value))}
                    className="flex-1 accent-[#7C9A51] cursor-pointer"
                  />
                  <span className="font-pixel text-[14px] font-bold text-[#3D5C1E] tabular-nums w-10 text-right">
                    {progressPct}%
                  </span>
                </div>
              )}
            </div>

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
                {editingItem ? 'Save dream' : 'Pin to board'}
              </button>
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
