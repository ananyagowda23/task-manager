import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { useMochi } from '../../context/MochiContext';
import { useVisionBoard, type VisionItemDraft } from '../../hooks/useVisionBoard';
import { type VisionItem } from '../../types/vision';
import { ClipLine, EXPO_EASE as EXPO } from '../motion/MotionPrimitives';
import { BracketPanel, ChamferButton } from './BracketPanel';
import { ChequeredSeam } from './ChequeredSeam';
import { ContourBackdrop } from './ContourBackdrop';
import { DreamOrbitMap } from './DreamOrbitMap';
import { VisionDetailModal } from './VisionDetailModal';
import { VisionItemModal } from './VisionItemModal';
import { VisionStickerIcon } from './VisionStickerIcon';

/** User's Vision Board signature palette */
const VB = {
  roseQuartz: '#f9d8e1',
  roseLight: '#fdf4f7',
  roseHairline: '#e6c3cd',
  mistyBlue: '#abbdce',
  mistyLight: '#d8e3ec',
  cherry: '#4c0220',
  cherryDeep: '#350116',
  cherrySoft: '#6a1236',
} as const;

const CATEGORY_COLORS = ['#f9d8e1', '#abbdce', '#e7a9be', '#8fa9c2', '#f3c6d4', '#c5d2df'];

/** Soft tint lookup for card placeholders so they harmonize with the 3-color palette. */
function getPaletteTint(idx: number) {
  const tints = [
    { bg: 'linear-gradient(150deg, #fdf4f7 0%, #f9d8e1 100%)', text: '#4c0220', accent: '#4c0220' },
    { bg: 'linear-gradient(150deg, #edf2f6 0%, #abbdce 100%)', text: '#220612', accent: '#4c0220' },
    { bg: 'linear-gradient(150deg, #5e082b 0%, #4c0220 100%)', text: '#fdf4f7', accent: '#abbdce' },
  ];
  return tints[idx % tints.length];
}

export function VisionBoardPage() {
  const { pushToast, triggerMode } = useMochi();
  const board = useVisionBoard();

  const [activeFilter, setActiveFilter] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'timeline' | 'masonry'>('timeline');
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<VisionItem | null>(null);
  const [detailItemId, setDetailItemId] = useState<string | null>(null);

  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const [editingInspo, setEditingInspo] = useState(false);
  const [quoteDraft, setQuoteDraft] = useState('');
  const [dreamingDraft, setDreamingDraft] = useState('');
  const [goalDraft, setGoalDraft] = useState('');

  const [addCatOpen, setAddCatOpen] = useState(false);
  const [newCatLabel, setNewCatLabel] = useState('');

  // Hero interactive cursor tilt + soft Misty Blue halo over VISION BOARD 2027 artwork
  const heroRef = useRef<HTMLElement>(null);
  const [heroPointer, setHeroPointer] = useState({ x: 0, y: 0, active: false, px: 50, py: 50 });

  // Globe meridian rotation for Block 2 plate
  const [globeAngle, setGlobeAngle] = useState(0);
  const globeRef = useRef<HTMLDivElement>(null);

  // Rotating square scroll marker on Block 3 timeline rail
  const timelineRef = useRef<HTMLDivElement>(null);
  const [railProgress, setRailProgress] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    let rafId = 0;
    let inView = true;
    const start = performance.now();

    const tick = (now: number) => {
      rafId = 0;
      if (!inView || document.hidden) return;
      const elapsed = (now - start) / 1000;
      setGlobeAngle((elapsed / 10) * Math.PI * 2);
      rafId = window.requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        if (inView && !rafId) rafId = window.requestAnimationFrame(tick);
      },
      { threshold: 0.05 },
    );
    if (globeRef.current) io.observe(globeRef.current);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      io.disconnect();
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const el = timelineRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const vh = window.innerHeight || 1;
        const total = Math.max(1, rect.height + vh * 0.4);
        const p = Math.max(0, Math.min(1, (vh * 0.7 - rect.top) / total));
        setRailProgress(p);
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const handleHeroMove = (e: React.PointerEvent<HTMLElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = heroRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    setHeroPointer({
      x: nx,
      y: ny,
      active: true,
      px: ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100,
      py: ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100,
    });
  };

  const categoryById = useMemo(
    () => Object.fromEntries(board.categories.map((c) => [c.id, c])),
    [board.categories],
  );

  const visibleItems = useMemo(() => {
    if (activeFilter === 'all') return board.items;
    if (activeFilter === 'favorites') return board.items.filter((i) => i.favorite);
    return board.items.filter((i) => i.categoryId === activeFilter);
  }, [activeFilter, board.items]);

  const favoriteItems = useMemo(
    () => board.items.filter((i) => i.favorite),
    [board.items],
  );

  const datedCount = useMemo(
    () => board.items.filter((i) => Boolean(i.targetDate)).length,
    [board.items],
  );

  const nextTargetDream = useMemo(
    () =>
      [...board.items]
        .filter((i) => Boolean(i.targetDate))
        .sort((a, b) => a.targetDate.localeCompare(b.targetDate))[0] ??
      board.items[0] ??
      null,
    [board.items],
  );

  const detailItem = useMemo(
    () => board.items.find((i) => i.id === detailItemId) ?? null,
    [board.items, detailItemId],
  );

  const handleSaveItem = (draft: VisionItemDraft) => {
    if (editingItem) {
      board.updateItem(editingItem.id, draft);
      pushToast('Dream updated!', draft.title, VB.roseQuartz);
    } else {
      board.addItem(draft);
      triggerMode('happy', 2200);
      pushToast('Pinned to your universe!', draft.title, VB.mistyBlue);
    }
  };

  const openInspoEdit = () => {
    setQuoteDraft(board.inspiration.featuredQuote);
    setDreamingDraft(board.inspiration.dreamingAbout);
    setGoalDraft(board.inspiration.featuredGoal);
    setEditingInspo(true);
  };

  const saveInspo = (e: FormEvent) => {
    e.preventDefault();
    board.updateInspiration({
      featuredQuote: quoteDraft.trim() || board.inspiration.featuredQuote,
      dreamingAbout: dreamingDraft.trim(),
      featuredGoal: goalDraft.trim(),
    });
    setEditingInspo(false);
    pushToast('Inspiration updated', undefined, VB.roseQuartz);
  };

  const handleAddCategory = (e: FormEvent) => {
    e.preventDefault();
    if (!newCatLabel.trim()) return;
    const color = CATEGORY_COLORS[board.categories.length % CATEGORY_COLORS.length];
    const createdId = board.addCategory(newCatLabel, color);
    setNewCatLabel('');
    setAddCatOpen(false);
    if (createdId) {
      pushToast('Category added!', newCatLabel.trim(), color);
    }
  };

  const openAddModal = () => {
    setEditingItem(null);
    setModalOpen(true);
  };

  const meridianRx = Math.max(0.5, Math.abs(Math.cos(globeAngle)) * 18);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.3, ease: EXPO }}
      className="relative w-full pb-[96px] font-space overflow-x-clip rounded-[28px]"
      style={{ backgroundColor: VB.roseLight, color: VB.cherry }}
    >
      {/* ===== BLOCK 1: LIGHT ROSE QUARTZ HERO (Artwork Centerpiece + Contour Backdrop + Bracket Panels) ===== */}
      <section
        ref={heroRef}
        onPointerMove={handleHeroMove}
        onPointerLeave={() => setHeroPointer((p) => ({ ...p, x: 0, y: 0, active: false }))}
        className="relative isolate overflow-hidden rounded-t-[28px] min-h-[calc(100svh-3rem)] flex flex-col justify-between p-5 sm:p-8 lg:p-9 border border-[#e6c3cd]"
        style={{
          background:
            'radial-gradient(circle at 50% 44%, #fffafc 0%, #fdf4f7 48%, #f9d8e1 100%)',
        }}
      >
        <ContourBackdrop lineColor="rgba(76, 2, 32, 0.1)" />

        {/* Soft cursor-tracking Misty Blue editorial aura over the hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] transition-opacity duration-300"
          style={{
            opacity: heroPointer.active ? 1 : 0,
            background: `radial-gradient(360px circle at ${heroPointer.px}% ${heroPointer.py}%, rgba(171, 189, 206, 0.34) 0%, rgba(171, 189, 206, 0) 70%)`,
          }}
        />

        {/* Masthead (Logo Left · Centered Nav · Action Right) */}
        <header className="relative z-20 flex items-center justify-between gap-4 border-b pb-4" style={{ borderColor: 'rgba(76, 2, 32, 0.14)' }}>
          <div className="flex items-center gap-2.5 text-[13px] font-bold uppercase tracking-[0.2em]" style={{ color: VB.cherry }}>
            <VisionStickerIcon sticker="flower" size={18} color={VB.cherry} />
            <span>Ananya · 2027</span>
          </div>

          <nav
            className="hidden xl:flex items-center gap-12 text-[12px] font-bold uppercase tracking-[0.16em] absolute left-1/2 -translate-x-1/2"
            aria-label="Vision board sections"
          >
            <a href="#vision-season" className="no-underline transition-colors" style={{ color: VB.cherry }}>
              <span className="hover:text-[#6f8ba6]">2027 Orbit</span>
            </a>
            <a href="#vision-timeline" className="no-underline transition-colors" style={{ color: VB.cherry }}>
              <span className="hover:text-[#6f8ba6]">Timeline</span>
            </a>
            <a href="#vision-favorites" className="no-underline transition-colors" style={{ color: VB.cherry }}>
              <span className="hover:text-[#6f8ba6]">Favorites</span>
            </a>
            <a href="#vision-signoff" className="no-underline transition-colors" style={{ color: VB.cherry }}>
              <span className="hover:text-[#6f8ba6]">Sign-off</span>
            </a>
          </nav>

          <button
            type="button"
            onClick={openAddModal}
            className="bg-transparent border-0 p-0 text-[12.5px] font-bold uppercase tracking-[0.14em] cursor-pointer transition-colors hover:opacity-75 whitespace-nowrap"
            style={{ color: VB.cherry }}
          >
            <span aria-hidden="true">[ </span>
            Add dream
            <span aria-hidden="true"> → ]</span>
          </button>
        </header>

        {/* Center Hero Overlay Composition: Left Identity · Center VISION BOARD 2027 Art · Right Bracket Panels */}
        <div className="relative z-10 my-auto py-8 grid grid-cols-1 lg:grid-cols-[minmax(275px,1fr)_minmax(280px,1.05fr)_minmax(215px,0.72fr)] xl:grid-cols-[minmax(340px,1.02fr)_minmax(360px,1.12fr)_minmax(230px,0.68fr)] items-center gap-8 lg:gap-5">
          {/* Left Rail: Exact KIMI/GRIDO1 typography (Space Grotesk 400 eyebrow + Oswald 700 2-line display, no clip) */}
          <div className="space-y-8 order-2 lg:order-1 min-w-0">
            <div className="space-y-2">
              <span
                className="block font-space text-[15px] font-normal uppercase tracking-[0.02em] leading-[0.9]"
                style={{ color: 'rgba(76, 2, 32, 0.38)' }}
              >
                dreamer_027
              </span>
              <h1
                className="font-oswald m-0 uppercase font-bold leading-[0.94] tracking-[-0.01em] text-[56px] sm:text-[74px] lg:text-[64px] xl:text-[80px] 2xl:text-[90px]"
                style={{ color: VB.cherry }}
              >
                <motion.span
                  className="block whitespace-nowrap"
                  initial={{ opacity: 0, y: '0.32em' }}
                  animate={{ opacity: 1, y: '0em' }}
                  transition={{ duration: 0.72, delay: 0.06, ease: EXPO }}
                >
                  My little
                </motion.span>
                <motion.span
                  className="block whitespace-nowrap"
                  initial={{ opacity: 0, y: '0.32em' }}
                  animate={{ opacity: 1, y: '0em' }}
                  transition={{ duration: 0.76, delay: 0.16, ease: EXPO }}
                >
                  universe
                </motion.span>
              </h1>
            </div>

            <motion.ul
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, delay: 0.28, ease: EXPO }}
              className="list-none m-0 p-0 space-y-3 font-space text-[16px] font-normal uppercase leading-[0.95] tracking-[0.01em]"
              style={{ color: VB.cherry }}
            >
              <li className="flex items-center gap-2.5">
                <VisionStickerIcon sticker="star" size={15} color={VB.cherry} />
                <span>2027 vision edition</span>
              </li>
              <li className="flex items-center gap-2.5">
                <VisionStickerIcon sticker="sparkle" size={15} color="#5c7894" />
                <span>Curated by Ananya</span>
              </li>
              <li className="flex items-center gap-2.5">
                <VisionStickerIcon sticker="heart" size={15} color={VB.cherry} />
                <span>{board.stats.total} dreams pinned</span>
              </li>
            </motion.ul>
          </div>

          {/* CENTERPIECE: Transparent cropped VISION BOARD 2027 PNG (zero white box, zero clipping!) */}
          <motion.div
            initial={{ opacity: 0, y: 38, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.1, ease: EXPO }}
            className="order-1 lg:order-2 flex items-center justify-center relative py-2"
          >
            {/* Subtle Misty Blue halo behind centerpiece */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-[86%] aspect-square max-w-[450px] rounded-full"
              style={{
                background:
                  'radial-gradient(circle, rgba(171, 189, 206, 0.38) 0%, rgba(249, 216, 225, 0.22) 48%, rgba(249, 216, 225, 0) 74%)',
                transform: `translate3d(${heroPointer.x * -10}px, ${heroPointer.y * -8}px, 0)`,
              }}
            />

            <div
              className="relative z-10 w-full max-w-[480px] flex items-center justify-center will-change-transform transition-transform duration-200 ease-out"
              style={{
                transform: `perspective(950px) translate3d(${heroPointer.x * 14}px, ${heroPointer.y * 10}px, 0) rotateY(${heroPointer.x * 4.5}deg) rotateX(${heroPointer.y * -3.5}deg)`,
              }}
            >
              <img
                src="/vision-board-2027.png"
                alt="Vision Board 2027 embroidered collage artwork"
                className="w-full h-auto block object-contain select-none pointer-events-none"
                style={{
                  filter: 'drop-shadow(0 16px 32px rgba(76, 2, 32, 0.14))',
                }}
              />
            </div>
          </motion.div>

          {/* Right Rail: Two Signature Bracket Panels (Dark Cherry corners) */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3, ease: EXPO }}
            className="order-3 flex flex-col sm:flex-row lg:flex-col gap-5 w-full"
          >
            {/* Panel 1 — Next Dream */}
            <BracketPanel cornerColor={VB.cherry} className="glass-vision-panel flex-1">
              <div className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: '#5c7894' }}>
                Next dream
              </div>
              <div className="mt-3 space-y-1 text-[13px] uppercase leading-tight" style={{ color: VB.cherry }}>
                <div className="font-bold truncate">
                  {nextTargetDream ? nextTargetDream.title : 'Add your first dream'}
                </div>
                <div className="opacity-70 truncate">
                  {nextTargetDream
                    ? categoryById[nextTargetDream.categoryId]?.label ?? 'Scrapbook'
                    : 'Waiting to be pinned'}
                </div>
                {nextTargetDream?.targetDate && (
                  <div className="font-bold" style={{ color: '#5c7894' }}>
                    {new Date(`${nextTargetDream.targetDate}T12:00:00Z`).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </div>
                )}
              </div>
              <svg
                viewBox="0 0 110 38"
                className="w-[82px] h-[28px] mt-3 opacity-80"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M6 28 C28 6, 46 34, 68 14 C82 2, 96 18, 104 12"
                  stroke={VB.cherry}
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
                <circle cx="68" cy="14" r="3" fill={VB.mistyBlue} stroke={VB.cherry} strokeWidth="1.2" />
                <circle cx="104" cy="12" r="2.6" fill={VB.cherry} />
              </svg>
            </BracketPanel>

            {/* Panel 2 — Board Stats (Oswald Condensed Numbers) */}
            <BracketPanel cornerColor={VB.cherry} className="glass-vision-panel flex-1">
              <div className="text-[11px] font-bold uppercase tracking-[0.16em]" style={{ color: '#5c7894' }}>
                Board stats
              </div>
              <dl className="m-0 mt-4 grid grid-cols-3 gap-2 text-center">
                <div>
                  <dt className="text-[10.5px] font-bold uppercase tracking-[0.06em] opacity-70">
                    Dreams
                  </dt>
                  <dd className="m-0 mt-1 font-oswald text-[36px] font-bold leading-[0.86] tabular-nums" style={{ color: VB.cherry }}>
                    {board.stats.total}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10.5px] font-bold uppercase tracking-[0.06em] opacity-70">
                    Favs
                  </dt>
                  <dd className="m-0 mt-1 font-oswald text-[36px] font-bold leading-[0.86] tabular-nums" style={{ color: '#5c7894' }}>
                    {board.stats.favorites}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10.5px] font-bold uppercase tracking-[0.06em] opacity-70">
                    Photos
                  </dt>
                  <dd className="m-0 mt-1 font-oswald text-[36px] font-bold leading-[0.86] tabular-nums" style={{ color: VB.cherry }}>
                    {board.stats.withPhotos}
                  </dd>
                </div>
              </dl>
            </BracketPanel>
          </motion.div>
        </div>

        {/* Hero Foot Actions Row */}
        <div
          className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t pt-5"
          style={{ borderColor: 'rgba(76, 2, 32, 0.14)' }}
        >
          <div className="hidden sm:block max-w-[300px] text-[12px] uppercase tracking-[0.06em] leading-snug opacity-75">
            “{board.inspiration.featuredQuote}”
          </div>

          <ChamferButton
            onClick={openAddModal}
            bgColor={VB.cherry}
            accentColor={VB.mistyBlue}
            textColor={VB.roseQuartz}
            hoverTextColor={VB.cherry}
          >
            Add dream
          </ChamferButton>

          <div className="flex items-center gap-5 text-[12px] font-bold uppercase tracking-[0.1em]">
            <button
              type="button"
              onClick={() => setViewMode((v) => (v === 'timeline' ? 'masonry' : 'timeline'))}
              className="bg-transparent border-0 p-0 cursor-pointer uppercase tracking-[0.1em] hover:opacity-65 transition-opacity"
              style={{ color: VB.cherry }}
            >
              {viewMode === 'timeline' ? 'Grid view' : 'Rail view'}
            </button>
            {board.items.length > 1 && (
              <button
                type="button"
                onClick={() => {
                  board.shuffleItems();
                  pushToast('Board shuffled!', undefined, VB.mistyBlue);
                }}
                className="bg-transparent border-0 p-0 cursor-pointer uppercase tracking-[0.1em] hover:opacity-65 transition-opacity"
                style={{ color: VB.cherry }}
              >
                Shuffle ✦
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ===== CHEQUERED DISSOLVE SEAM #1 (Rose Quartz -> Dark Cherry, Misty Blue Accent) ===== */}
      <div className="-mb-px" style={{ backgroundColor: VB.cherry }}>
        <ChequeredSeam carry="light" surfaceColor={VB.roseQuartz} accentColor={VB.mistyBlue} />
      </div>

      {/* ===== BLOCK 2: DARK CHERRY SURFACE ("DREAMS IN MOTION." + DreamOrbitMap + Cut-Corner Plate) ===== */}
      <section
        id="vision-season"
        className="relative isolate overflow-hidden px-5 sm:px-10 py-16 sm:py-24 min-h-[620px] flex flex-col justify-between gap-12"
        style={{ backgroundColor: VB.cherry, color: VB.roseLight }}
      >
        <DreamOrbitMap />

        {/* Left Rail Headline + Rule + Intro */}
        <div className="relative z-10 max-w-[340px] space-y-5">
          <h2 className="font-oswald m-0 uppercase font-bold leading-[0.9] text-[46px] sm:text-[62px]" style={{ color: VB.mistyBlue }}>
            <ClipLine text="Dreams" inView delay={0.04} duration={0.78} />
            <span className="block overflow-hidden pb-[0.12em] -mb-[0.06em]">
              <motion.span
                className="block will-change-transform"
                initial={{ y: '112%', opacity: 0 }}
                whileInView={{ y: '0%', opacity: 1 }}
                viewport={{ once: true, amount: 0.12 }}
                transition={{ delay: 0.14, duration: 0.82, ease: EXPO }}
              >
                in motion<span style={{ color: VB.roseLight }}>.</span>
              </motion.span>
            </span>
          </h2>
          <span className="block w-8 h-[2px]" style={{ backgroundColor: VB.mistyBlue }} aria-hidden="true" />
          <p className="m-0 text-[14.5px] uppercase tracking-[0.05em] leading-relaxed" style={{ color: VB.roseQuartz }}>
            {board.inspiration.dreamingAbout ||
              "Every little goal is a step forward. Here's how 2027 is shaping up."}
          </p>
        </div>

        {/* Bottom Row: Cut-Corner 2027 North Star Plate (with spinning globe!) */}
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          {/* Category Filter Pills along bottom-left */}
          <div className="flex flex-wrap items-center gap-2 max-w-[740px]">
            <button
              type="button"
              onClick={() => setActiveFilter('all')}
              className="rounded-full px-3.5 py-1.5 text-[11.5px] font-bold uppercase tracking-[0.08em] border cursor-pointer transition-colors"
              style={{
                backgroundColor: activeFilter === 'all' ? VB.mistyBlue : 'rgba(255,255,255,0.06)',
                borderColor: activeFilter === 'all' ? VB.mistyBlue : 'rgba(249,216,225,0.28)',
                color: activeFilter === 'all' ? VB.cherry : VB.roseLight,
              }}
            >
              All ({board.items.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter('favorites')}
              className="rounded-full px-3.5 py-1.5 text-[11.5px] font-bold uppercase tracking-[0.08em] border cursor-pointer transition-colors"
              style={{
                backgroundColor: activeFilter === 'favorites' ? VB.roseQuartz : 'rgba(255,255,255,0.06)',
                borderColor: activeFilter === 'favorites' ? VB.roseQuartz : 'rgba(249,216,225,0.28)',
                color: activeFilter === 'favorites' ? VB.cherry : VB.roseLight,
              }}
            >
              ♥ Favs ({board.stats.favorites})
            </button>
            {board.categories.map((cat) => {
              const active = activeFilter === cat.id;
              return (
                <span key={cat.id} className="inline-flex items-center">
                  <button
                    type="button"
                    onClick={() => setActiveFilter(cat.id)}
                    className="rounded-full px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-[0.06em] border cursor-pointer transition-colors inline-flex items-center gap-1.5"
                    style={{
                      backgroundColor: active ? VB.roseQuartz : 'rgba(255,255,255,0.04)',
                      borderColor: active ? VB.roseQuartz : 'rgba(249,216,225,0.22)',
                      color: active ? VB.cherry : VB.roseQuartz,
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{ backgroundColor: active ? VB.cherry : cat.color }}
                    />
                    {cat.label}
                  </button>
                  {cat.isCustom && (
                    <button
                      type="button"
                      onClick={() => {
                        board.removeCategory(cat.id);
                        if (activeFilter === cat.id) setActiveFilter('all');
                      }}
                      aria-label={`Remove ${cat.label}`}
                      className="bg-transparent border-0 text-white/55 hover:text-[#abbdce] cursor-pointer px-1"
                    >
                      ×
                    </button>
                  )}
                </span>
              );
            })}

            {!addCatOpen ? (
              <button
                type="button"
                onClick={() => setAddCatOpen(true)}
                className="rounded-full bg-transparent border border-dashed px-3 py-1.5 text-[11.5px] font-bold uppercase tracking-[0.08em] cursor-pointer"
                style={{ borderColor: 'rgba(171,189,206,0.55)', color: VB.mistyBlue }}
              >
                + Category
              </button>
            ) : (
              <form onSubmit={handleAddCategory} className="inline-flex items-center gap-1.5">
                <input
                  type="text"
                  autoFocus
                  value={newCatLabel}
                  onChange={(e) => setNewCatLabel(e.target.value)}
                  placeholder="Category..."
                  className="w-[136px] rounded-full border bg-[#350116] px-3 py-1 text-[12px] text-white focus:outline-none"
                  style={{ borderColor: VB.mistyBlue }}
                />
                <button
                  type="submit"
                  className="rounded-full border-0 px-3 py-1 text-[11.5px] font-bold cursor-pointer"
                  style={{ backgroundColor: VB.mistyBlue, color: VB.cherry }}
                >
                  Add
                </button>
              </form>
            )}
          </div>

          {/* Signature Cut-Corner Standings Plate (adapted for 2027 North Star) */}
          <div
            ref={globeRef}
            className="relative shrink-0 w-full sm:w-[292px] min-h-[96px] grid grid-cols-[90px_1fr] items-center"
            style={{
              backgroundColor: VB.cherryDeep,
              border: `1px solid ${VB.mistyBlue}`,
              clipPath: 'polygon(0 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%)',
            }}
          >
            {/* Left Globe Cell */}
            <div
              className="h-full flex flex-col items-center justify-center gap-2 py-3 px-2 border-r"
              style={{ borderColor: VB.mistyBlue }}
            >
              <svg width={38} height={24} viewBox="0 0 37 23" fill="none" aria-hidden="true">
                <ellipse cx="18.5" cy="11.5" rx="18" ry="11" stroke={VB.mistyBlue} strokeWidth="1" />
                <line x1="0.5" y1="11.5" x2="36.5" y2="11.5" stroke={VB.mistyBlue} strokeWidth="1" />
                <ellipse cx="18.5" cy="11.5" rx={meridianRx} ry="11" stroke={VB.mistyBlue} strokeWidth="1" />
              </svg>
              <div className="text-[11px] font-bold uppercase tracking-[0.06em] leading-none">
                <span style={{ color: VB.roseLight }}>VB </span>
                <span style={{ color: VB.mistyBlue }}>/ 2027</span>
              </div>
            </div>

            {/* Right Stats / Goal Cell */}
            <div className="py-3 px-4 space-y-1.5 text-[12px] uppercase leading-tight">
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold truncate" style={{ color: VB.roseQuartz }}>
                  {board.inspiration.featuredGoal || 'Set north star'}
                </span>
                <button
                  type="button"
                  onClick={openInspoEdit}
                  className="bg-transparent border-0 p-0 text-[10.5px] font-bold uppercase underline cursor-pointer shrink-0"
                  style={{ color: VB.mistyBlue }}
                >
                  Edit
                </button>
              </div>
              <dl className="m-0 space-y-1 text-[11.5px]">
                <div className="flex items-center gap-2">
                  <dt className="font-bold w-6" style={{ color: VB.mistyBlue }}>{board.stats.total}</dt>
                  <dd className="m-0 text-white/85">dreams pinned</dd>
                </div>
                <div className="flex items-center gap-2">
                  <dt className="font-bold w-6" style={{ color: VB.mistyBlue }}>{board.stats.favorites}</dt>
                  <dd className="m-0 text-white/85">favorites saved</dd>
                </div>
                <div className="flex items-center gap-2">
                  <dt className="font-bold w-6" style={{ color: VB.mistyBlue }}>{datedCount}</dt>
                  <dd className="m-0 text-white/85">dated milestones.</dd>
                </div>
              </dl>
            </div>
          </div>
        </div>

        {/* Inline Editable Inspiration Drawer */}
        {editingInspo && (
          <form
            onSubmit={saveInspo}
            className="relative z-10 rounded-[18px] border p-5 space-y-3"
            style={{ backgroundColor: VB.cherryDeep, borderColor: 'rgba(171,189,206,0.45)' }}
          >
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="block space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: VB.roseQuartz }}>
                  Featured quote
                </span>
                <textarea
                  rows={2}
                  value={quoteDraft}
                  onChange={(e) => setQuoteDraft(e.target.value)}
                  className="w-full rounded-[10px] border border-white/20 bg-[#250110] px-3 py-2 text-[13px] text-white resize-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: VB.mistyBlue }}>
                  Dreaming about
                </span>
                <textarea
                  rows={2}
                  value={dreamingDraft}
                  onChange={(e) => setDreamingDraft(e.target.value)}
                  className="w-full rounded-[10px] border border-white/20 bg-[#250110] px-3 py-2 text-[13px] text-white resize-none"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: VB.roseQuartz }}>
                  North star goal
                </span>
                <textarea
                  rows={2}
                  value={goalDraft}
                  onChange={(e) => setGoalDraft(e.target.value)}
                  className="w-full rounded-[10px] border border-white/20 bg-[#250110] px-3 py-2 text-[13px] text-white resize-none"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingInspo(false)}
                className="rounded-full bg-white/10 border-0 px-4 py-1.5 text-[12px] font-bold text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full border-0 px-4 py-1.5 text-[12px] font-bold cursor-pointer"
                style={{ backgroundColor: VB.mistyBlue, color: VB.cherry }}
              >
                Save
              </button>
            </div>
          </form>
        )}

        {board.storageWarning && (
          <p className="relative z-10 m-0 text-[12.5px]" style={{ color: VB.roseQuartz }}>
            {board.storageWarning}
          </p>
        )}
      </section>

      {/* ===== BLOCK 3: DEEPER DARK CHERRY TIMELINE ("FROM DREAMS TO REALITY") ===== */}
      <section
        id="vision-timeline"
        ref={timelineRef}
        className="relative px-5 sm:px-10 py-16 sm:py-22 space-y-12 border-t"
        style={{ backgroundColor: VB.cherryDeep, color: VB.roseLight, borderColor: 'rgba(249,216,225,0.12)' }}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-oswald m-0 uppercase font-bold leading-[0.9] text-[42px] sm:text-[60px] text-white">
            From dreams <span style={{ color: VB.roseQuartz }}>to reality</span>
          </h2>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setViewMode(viewMode === 'timeline' ? 'masonry' : 'timeline')}
              className="rounded-full bg-white/10 hover:bg-white/20 border border-white/25 px-4 py-1.5 text-[11.5px] font-bold uppercase tracking-[0.1em] text-white cursor-pointer"
            >
              {viewMode === 'timeline' ? 'Switch to masonry' : 'Switch to rail'}
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="rounded-full border-0 px-4 py-1.5 text-[11.5px] font-bold uppercase tracking-[0.1em] cursor-pointer transition-colors"
              style={{ backgroundColor: VB.mistyBlue, color: VB.cherry }}
            >
              + Add dream
            </button>
          </div>
        </div>

        {visibleItems.length === 0 ? (
          <div className="rounded-[20px] border border-dashed py-16 px-6 text-center space-y-4" style={{ borderColor: 'rgba(249,216,225,0.3)' }}>
            <div className="flex justify-center gap-2" aria-hidden="true">
              <VisionStickerIcon sticker="star" size={24} color={VB.roseQuartz} />
              <VisionStickerIcon sticker="flower" size={28} color={VB.mistyBlue} />
              <VisionStickerIcon sticker="moon" size={24} color={VB.roseQuartz} />
            </div>
            <h3 className="font-oswald m-0 uppercase text-[32px] font-bold text-white">
              Your universe is empty
            </h3>
            <p className="m-0 text-[13.5px] uppercase tracking-[0.06em] max-w-[46ch] mx-auto" style={{ color: VB.roseQuartz }}>
              Upload photos, pin quotes, travel dreams, or quiet goals to build your 2027 editorial collage.
            </p>
            <ChamferButton
              onClick={openAddModal}
              bgColor={VB.cherry}
              accentColor={VB.mistyBlue}
              textColor={VB.roseQuartz}
              hoverTextColor={VB.cherry}
            >
              Pin your first dream
            </ChamferButton>
          </div>
        ) : viewMode === 'timeline' ? (
          <div className="relative py-4">
            {/* Vertical center rail */}
            <span
              aria-hidden="true"
              className="hidden md:block absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-px"
              style={{ backgroundColor: 'rgba(249,216,225,0.2)' }}
            />
            {/* Misty Blue progress thread */}
            <span
              aria-hidden="true"
              className="hidden md:block absolute left-1/2 -translate-x-1/2 top-0 w-[2px] origin-top"
              style={{
                backgroundColor: VB.mistyBlue,
                height: `${Math.max(4, Math.min(100, railProgress * 100))}%`,
              }}
            />
            {/* Rotating square marker */}
            <span
              aria-hidden="true"
              className="hidden md:block absolute left-1/2 w-3.5 h-3.5 border"
              style={{
                backgroundColor: VB.roseQuartz,
                borderColor: VB.cherryDeep,
                top: `${Math.max(2, Math.min(98, railProgress * 100))}%`,
                transform: `translate(-50%, -50%) rotate(${railProgress * 900}deg)`,
              }}
            />

            <div className="space-y-12 md:space-y-16">
              {visibleItems.map((item, idx) => {
                const cat = categoryById[item.categoryId];
                const tint = getPaletteTint(idx);
                const isLeft = idx % 2 === 0;
                const dimmed = hoveredId !== null && hoveredId !== item.id;
                const isDragOver = dragOverId === item.id && draggedId !== item.id;

                return (
                  <div
                    key={item.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggedId(item.id);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', item.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverId(item.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverId === item.id) setDragOverId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const src = e.dataTransfer.getData('text/plain') || draggedId;
                      if (src && src !== item.id) board.reorderItems(src, item.id);
                      setDraggedId(null);
                      setDragOverId(null);
                    }}
                    onDragEnd={() => {
                      setDraggedId(null);
                      setDragOverId(null);
                    }}
                    onMouseEnter={() => setHoveredId(item.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    onClick={() => setDetailItemId(item.id)}
                    className={`grid grid-cols-1 md:grid-cols-2 gap-6 items-center cursor-pointer transition-opacity duration-300 ${
                      dimmed ? 'md:opacity-40' : 'opacity-100'
                    }`}
                  >
                    {/* Stepped-Corner Plate */}
                    <div className={isLeft ? 'md:pr-10' : 'md:order-2 md:pl-10'}>
                      <div
                        className="relative border p-2 transition-transform duration-300 hover:scale-[1.015]"
                        style={{
                          backgroundColor: 'rgba(249,216,225,0.08)',
                          borderColor: isDragOver ? VB.mistyBlue : 'rgba(249,216,225,0.28)',
                          clipPath:
                            'polygon(16px 0, 100% 0, 100% calc(100% - 16px), calc(100% - 16px) 100%, 0 100%, 0 16px)',
                        }}
                      >
                        {item.imageDataUrl ? (
                          <img
                            src={item.imageDataUrl}
                            alt={item.title}
                            className="w-full h-[240px] sm:h-[290px] object-cover block"
                            style={{
                              clipPath:
                                'polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px)',
                            }}
                          />
                        ) : (
                          <div
                            className="w-full min-h-[195px] p-6 flex flex-col justify-between"
                            style={{
                              background: tint.bg,
                              color: tint.text,
                              clipPath:
                                'polygon(12px 0, 100% 0, 100% calc(100% - 12px), calc(100% - 12px) 100%, 0 100%, 0 12px)',
                            }}
                          >
                            <VisionStickerIcon
                              sticker={item.sticker === 'none' ? 'sparkle' : item.sticker}
                              size={26}
                              color={tint.accent}
                            />
                            <div className="font-oswald uppercase text-[32px] leading-[0.95] font-bold">
                              {item.title}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Metadata & Year/Index Column */}
                    <div className={`space-y-2.5 ${isLeft ? 'md:pl-10 text-left' : 'md:order-1 md:pr-10 md:text-right'}`}>
                      <div className={`flex items-center gap-3 ${isLeft ? '' : 'md:justify-end'}`}>
                        <span
                          className="font-oswald text-[38px] sm:text-[44px] font-bold leading-none tabular-nums"
                          style={{ color: 'rgba(249,216,225,0.42)' }}
                        >
                          {item.targetDate ? item.targetDate.slice(0, 4) : String(idx + 1).padStart(2, '0')}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            board.toggleFavorite(item.id);
                          }}
                          aria-label={item.favorite ? 'Remove favorite' : 'Favorite'}
                          className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border-0 text-[16px] cursor-pointer"
                          style={{ color: item.favorite ? VB.roseQuartz : '#FFFFFF' }}
                        >
                          {item.favorite ? '♥' : '♡'}
                        </button>
                      </div>
                      {cat && (
                        <div className="text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: VB.mistyBlue }}>
                          {cat.label}
                        </div>
                      )}
                      <h3 className="font-oswald m-0 uppercase text-[28px] sm:text-[34px] font-bold leading-tight text-white">
                        {item.title}
                      </h3>
                      {item.description && (
                        <p className="m-0 text-[14px] leading-relaxed" style={{ color: VB.mistyLight }}>
                          {item.description}
                        </p>
                      )}
                      {item.trackProgress && (
                        <div className={`pt-1 flex items-center gap-3 ${isLeft ? '' : 'md:flex-row-reverse'}`}>
                          <div className="w-[140px] h-[5px] bg-white/15 overflow-hidden">
                            <div className="h-full" style={{ width: `${item.progressPct}%`, backgroundColor: VB.mistyBlue }} />
                          </div>
                          <span className="font-oswald text-[15px] tabular-nums" style={{ color: VB.mistyBlue }}>
                            {item.progressPct}%
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* Alternate Masonry Scrapbook View in 3-color palette */
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 space-y-4">
            {visibleItems.map((item, idx) => {
              const tint = getPaletteTint(idx);
              const cat = categoryById[item.categoryId];
              return (
                <div
                  key={item.id}
                  onClick={() => setDetailItemId(item.id)}
                  className="break-inside-avoid border overflow-hidden cursor-pointer transition-transform hover:-translate-y-1"
                  style={{
                    background: tint.bg,
                    borderColor: 'rgba(171,189,206,0.4)',
                    color: tint.text,
                    clipPath:
                      'polygon(14px 0, 100% 0, 100% calc(100% - 14px), calc(100% - 14px) 100%, 0 100%, 0 14px)',
                  }}
                >
                  {item.imageDataUrl && (
                    <img src={item.imageDataUrl} alt={item.title} className="w-full max-h-[240px] object-cover block" />
                  )}
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      {cat && (
                        <span className="text-[10.5px] font-bold uppercase tracking-[0.12em] opacity-80">
                          {cat.label}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          board.toggleFavorite(item.id);
                        }}
                        className="bg-transparent border-0 text-[16px] cursor-pointer"
                        style={{ color: item.favorite ? VB.cherry : tint.text }}
                      >
                        {item.favorite ? '♥' : '♡'}
                      </button>
                    </div>
                    <h3 className="font-oswald m-0 uppercase text-[22px] font-bold leading-tight">{item.title}</h3>
                    {item.description && <p className="m-0 text-[13px] opacity-85">{item.description}</p>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ===== CHEQUERED DISSOLVE SEAM #2 (Dark Cherry -> Light Rose Quartz, Misty Blue Accent) ===== */}
      <div className="-mb-px" style={{ backgroundColor: VB.roseLight }}>
        <ChequeredSeam carry="dark" surfaceColor={VB.cherryDeep} accentColor={VB.mistyBlue} />
      </div>

      {/* ===== BLOCK 4: LIGHT ROSE QUARTZ ("HEARTED DREAMS" + Dark Cherry Calendar Strip) ===== */}
      <section
        id="vision-favorites"
        className="relative isolate overflow-hidden px-5 sm:px-10 py-16 sm:py-22 space-y-10"
        style={{ backgroundColor: VB.roseLight, color: VB.cherry }}
      >
        <ContourBackdrop lineColor="rgba(76, 2, 32, 0.08)" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
          <div className="space-y-2">
            <span className="text-[11.5px] font-bold uppercase tracking-[0.2em]" style={{ color: '#5c7894' }}>
              From the scrapbook
            </span>
            <h2 className="font-oswald m-0 uppercase font-bold leading-[0.88] text-[48px] sm:text-[72px]" style={{ color: VB.cherry }}>
              <ClipLine text="Hearted" inView delay={0.04} duration={0.78} />
              <ClipLine text="dreams" inView delay={0.14} duration={0.82} />
            </h2>
          </div>

          <ChamferButton
            onClick={openAddModal}
            bgColor={VB.cherry}
            accentColor={VB.mistyBlue}
            textColor={VB.roseQuartz}
            hoverTextColor={VB.cherry}
          >
            Pin another dream
          </ChamferButton>
        </div>

        {/* Dark Cherry Calendar-style Highlight Strip */}
        <div
          className="relative z-10 rounded-[18px] p-5 sm:p-7"
          style={{ backgroundColor: VB.cherry, color: VB.roseLight }}
        >
          {favoriteItems.length === 0 ? (
            <p className="m-0 text-[13px] uppercase tracking-[0.08em]" style={{ color: VB.roseQuartz }}>
              Tap the ♥ on any dream to pin it into your highlight strip here.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {favoriteItems.slice(0, 4).map((fav, i) => (
                <button
                  key={fav.id}
                  type="button"
                  onClick={() => setDetailItemId(fav.id)}
                  className="text-left p-4 space-y-2 cursor-pointer transition-colors border relative"
                  style={{
                    backgroundColor: i === 0 ? 'rgba(171,189,206,0.14)' : 'rgba(255,255,255,0.04)',
                    borderColor: i === 0 ? VB.mistyBlue : 'rgba(249,216,225,0.18)',
                  }}
                >
                  <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: VB.mistyBlue }}>
                    <span>0{i + 1} · {categoryById[fav.categoryId]?.label ?? 'Dream'}</span>
                    <span style={{ color: VB.roseQuartz }}>♥</span>
                  </div>
                  <div className="font-oswald text-[22px] uppercase font-bold leading-tight text-white truncate">
                    {fav.title}
                  </div>
                  {fav.targetDate && (
                    <div className="text-[11px] uppercase tracking-[0.08em]" style={{ color: VB.roseQuartz }}>
                      Target · {fav.targetDate}
                    </div>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ===== BLOCK 5: MISTY BLUE OUTER EDGE + DARK CHERRY INSET PANEL (GRIDO1 Sign-Off!) ===== */}
      <footer
        id="vision-signoff"
        className="p-4 rounded-b-[28px]"
        style={{ backgroundColor: VB.mistyBlue }}
      >
        <div
          className="relative isolate overflow-hidden rounded-[18px] px-6 sm:px-10 py-14 sm:py-16 flex flex-col gap-12"
          style={{ backgroundColor: VB.cherryDeep, color: VB.roseLight }}
        >
          <ContourBackdrop lineColor="rgba(249, 216, 225, 0.1)" />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-10">
            <div className="space-y-3">
              <span className="text-[11.5px] font-bold uppercase tracking-[0.22em]" style={{ color: VB.mistyBlue }}>
                Ananya’s Room · Vision board 2027
              </span>
              <h2 className="font-oswald m-0 uppercase font-bold leading-[0.88] text-[46px] sm:text-[68px] text-white">
                Keep dreaming <br />
                <span style={{ color: VB.roseQuartz }}>forward</span>
              </h2>
            </div>

            {/* Subtle cropped emblem preview of the 2027 Vision Board art */}
            <div className="hidden sm:flex items-center justify-center rounded-[16px] px-6 py-4" style={{ backgroundColor: VB.roseQuartz }}>
              <img
                src="/vision-board-2027.png"
                alt=""
                aria-hidden="true"
                className="w-[190px] h-auto block object-contain pointer-events-none select-none"
              />
            </div>

            <div className="flex flex-col lg:items-end gap-2.5 text-[12.5px] font-bold uppercase tracking-[0.14em]">
              <a href="#vision-season" className="no-underline hover:opacity-75" style={{ color: VB.roseLight }}>
                2027 Orbit →
              </a>
              <a href="#vision-timeline" className="no-underline hover:opacity-75" style={{ color: VB.roseLight }}>
                Timeline →
              </a>
              <a href="#vision-favorites" className="no-underline hover:opacity-75" style={{ color: VB.roseLight }}>
                Favorites →
              </a>
              <button
                type="button"
                onClick={openAddModal}
                className="bg-transparent border-0 p-0 uppercase tracking-[0.14em] font-bold cursor-pointer hover:opacity-75"
                style={{ color: VB.mistyBlue }}
              >
                + Add dream
              </button>
            </div>
          </div>

          <div
            className="relative z-10 border-t pt-5 flex flex-wrap items-center justify-between gap-4 text-[11.5px] uppercase tracking-[0.14em]"
            style={{ borderColor: 'rgba(249,216,225,0.16)', color: 'rgba(249,216,225,0.52)' }}
          >
            <span>
              {board.stats.total} dreams · {board.categories.length} categories · rose quartz / misty blue / dark cherry
            </span>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="rounded-full border px-4 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] bg-transparent cursor-pointer transition-colors hover:bg-[#abbdce] hover:text-[#4c0220]"
              style={{ borderColor: 'rgba(171,189,206,0.5)', color: VB.mistyBlue }}
            >
              Back to top ↑
            </button>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <VisionItemModal
        open={modalOpen}
        editingItem={editingItem}
        categories={board.categories}
        defaultCategoryId={
          activeFilter !== 'all' && activeFilter !== 'favorites'
            ? activeFilter
            : board.categories[0]?.id ?? 'own-dreams'
        }
        onClose={() => setModalOpen(false)}
        onSave={handleSaveItem}
      />

      <VisionDetailModal
        item={detailItem}
        category={detailItem ? categoryById[detailItem.categoryId] ?? null : null}
        onClose={() => setDetailItemId(null)}
        onToggleFavorite={board.toggleFavorite}
        onUpdateProgress={board.updateItemProgress}
        onEdit={(item) => {
          setEditingItem(item);
          setModalOpen(true);
        }}
        onDelete={(id) => {
          board.deleteItem(id);
          pushToast('Removed from board', undefined, VB.roseQuartz);
        }}
      />
    </motion.div>
  );
}
