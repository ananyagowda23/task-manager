import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useMochi } from '../context/MochiContext';
import type { NavTab } from '../data/homeData';
import { MochiKitten } from './MochiKitten';

interface Anchor {
  x: number;
  y: number;
}

const CUSTOM_POS_KEY = 'ananyas-room-mochi-pos-v1';

function loadSavedPositions(): Partial<Record<NavTab, Anchor>> {
  try {
    const raw = window.localStorage.getItem(CUSTOM_POS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<Record<NavTab, Anchor>>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function savePositions(map: Partial<Record<NavTab, Anchor>>) {
  try {
    window.localStorage.setItem(CUSTOM_POS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota / private mode
  }
}

const BUBBLE_RESERVE_TOP = 68;
const VIEWPORT_PAD_DESKTOP = 20;
const VIEWPORT_PAD_MOBILE = 12;

function getSafeAnchor(
  tab: NavTab,
  vw: number,
  vh: number,
  boxW: number,
  boxH: number,
): Anchor {
  const isMobile = vw < 768;
  const pad = isMobile ? VIEWPORT_PAD_MOBILE : VIEWPORT_PAD_DESKTOP;
  const maxX = Math.max(pad, vw - boxW - pad);
  const maxY = Math.max(BUBBLE_RESERVE_TOP, vh - boxH - pad);

  if (isMobile) {
    const dockLeft = tab === 'Vision board';
    return {
      x: dockLeft ? pad : maxX,
      y: maxY,
    };
  }

  // Reserve comfortable extra bottom breathing room so speech bubble + controls never clip
  const comfyBottom = Math.max(BUBBLE_RESERVE_TOP, vh - boxH - 28);
  const rightCol = Math.max(pad, vw - boxW - 28);

  switch (tab) {
    case 'Home':
      // Sits higher in the open right space below Tonight with full text clearance
      return { x: Math.max(pad, rightCol - 18), y: comfyBottom - 16 };
    case 'Study':
      return {
        x: Math.max(pad, rightCol - 14),
        y: Math.max(BUBBLE_RESERVE_TOP + 24, Math.min(comfyBottom - 20, vh * 0.4)),
      };
    case 'Health & hygiene':
      return { x: Math.max(240, rightCol - 44), y: comfyBottom };
    case 'Internship':
      return {
        x: Math.max(pad, rightCol - 16),
        y: Math.max(BUBBLE_RESERVE_TOP + 24, Math.min(comfyBottom - 10, vh * 0.46)),
      };
    case 'Vision board':
      return { x: Math.max(240, rightCol - 64), y: comfyBottom };
  }
}

export function MochiCompanion() {
  const {
    activeTab,
    mode,
    playActivity,
    facing,
    wanderOffset,
    speech,
    sleeping,
    isPetting,
    setIsPetting,
    isStudying,
    equippedAccessory,
    equippedOutfit,
    activeDecor,
    petMochi,
    setWalkState,
    tabHidden,
    say,
  } = useMochi();

  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  const isMobile = viewport.w < 768;
  const widgetRef = useRef<HTMLDivElement>(null);
  const [boxSize, setBoxSize] = useState<{ w: number; h: number }>({
    w: isMobile ? 98 : 150,
    h: isMobile ? 78 : 120,
  });

  const savedPositionsRef = useRef<Partial<Record<NavTab, Anchor>>>(loadSavedPositions());
  const [isDragging, setIsDragging] = useState(false);
  const dragStateRef = useRef<{
    active: boolean;
    moved: boolean;
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startPosX: number;
    startPosY: number;
  } | null>(null);
  const skipNextClickRef = useRef(false);

  const [pos, setPos] = useState<Anchor>(() => {
    const saved = savedPositionsRef.current[activeTab];
    return saved ?? getSafeAnchor(activeTab, viewport.w, viewport.h, boxSize.w, boxSize.h);
  });
  const prevPosRef = useRef<Anchor>(pos);
  const prevTabRef = useRef<NavTab>(activeTab);
  const walkTimerRef = useRef<number | null>(null);
  const petHoverRef = useRef<number | null>(null);
  const firstMountRef = useRef(true);
  const moveSpeedRef = useRef(0);

  const walkToSpot = useCallback(
    (nextAnchor: Anchor, persist = true, gentleLine?: string) => {
      const pad = isMobile ? VIEWPORT_PAD_MOBILE : VIEWPORT_PAD_DESKTOP;
      const maxX = Math.max(pad, viewport.w - boxSize.w - pad);
      const maxY = Math.max(BUBBLE_RESERVE_TOP, viewport.h - boxSize.h - pad);
      const clamped: Anchor = {
        x: Math.max(pad, Math.min(maxX, nextAnchor.x)),
        y: Math.max(BUBBLE_RESERVE_TOP, Math.min(maxY, nextAnchor.y)),
      };

      const prev = prevPosRef.current;
      const dist = Math.hypot(clamped.x - prev.x, clamped.y - prev.y);
      prevPosRef.current = clamped;
      setPos(clamped);

      if (persist) {
        savedPositionsRef.current = { ...savedPositionsRef.current, [activeTab]: clamped };
        savePositions(savedPositionsRef.current);
      }

      if (dist > 14 && !sleeping) {
        const nextFacing = clamped.x < prev.x - 4 ? 'left' : 'right';
        const fast = dist > 260;
        const durationMs = fast ? 920 : 1080;
        moveSpeedRef.current = dist / (durationMs / 1000);
        setWalkState(fast ? 'running' : 'walking', nextFacing);
        if (walkTimerRef.current) window.clearTimeout(walkTimerRef.current);
        walkTimerRef.current = window.setTimeout(() => {
          moveSpeedRef.current = 0;
          setWalkState('none', nextFacing);
        }, durationMs);
      }

      if (gentleLine) {
        say(gentleLine, 2000);
      }
    },
    [activeTab, boxSize.h, boxSize.w, isMobile, say, setWalkState, sleeping, viewport.h, viewport.w],
  );

  useEffect(() => {
    let rafId = 0;
    const onResize = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        setViewport({ w: window.innerWidth, h: window.innerHeight });
      });
    };
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  // Measure real rendered height/width so text beneath Mochi can never clip on any viewport
  useLayoutEffect(() => {
    const el = widgetRef.current;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setBoxSize((prev) =>
          Math.abs(prev.w - rect.width) > 2 || Math.abs(prev.h - rect.height) > 2
            ? { w: Math.ceil(rect.width), h: Math.ceil(rect.height) }
            : prev,
        );
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isMobile]);

  useEffect(() => {
    const saved = savedPositionsRef.current[activeTab];
    const pad = isMobile ? VIEWPORT_PAD_MOBILE : VIEWPORT_PAD_DESKTOP;
    const maxX = Math.max(pad, viewport.w - boxSize.w - pad);
    const maxY = Math.max(BUBBLE_RESERVE_TOP, viewport.h - boxSize.h - pad);
    const fallback = getSafeAnchor(activeTab, viewport.w, viewport.h, boxSize.w, boxSize.h);
    const target: Anchor = saved
      ? {
          x: Math.max(pad, Math.min(maxX, saved.x)),
          y: Math.max(BUBBLE_RESERVE_TOP, Math.min(maxY, saved.y)),
        }
      : fallback;

    const prev = prevPosRef.current;
    const tabChanged = prevTabRef.current !== activeTab;
    const dist = Math.hypot(target.x - prev.x, target.y - prev.y);
    prevPosRef.current = target;
    prevTabRef.current = activeTab;
    setPos(target);

    if (firstMountRef.current) {
      firstMountRef.current = false;
      return;
    }

    // Only walk/run when navigating between tabs (not when hovering/resizing adjusts bounds)
    if (tabChanged && dist > 14 && !sleeping) {
      const nextFacing = target.x < prev.x - 4 ? 'left' : 'right';
      const fast = dist > 260;
      const durationMs = fast ? 920 : 1120;
      moveSpeedRef.current = dist / (durationMs / 1000);
      setWalkState(fast ? 'running' : 'walking', nextFacing);
      if (walkTimerRef.current) window.clearTimeout(walkTimerRef.current);
      walkTimerRef.current = window.setTimeout(() => {
        moveSpeedRef.current = 0;
        setWalkState('none', nextFacing);
      }, durationMs);
    }
  }, [activeTab, boxSize.h, boxSize.w, isMobile, setWalkState, sleeping, viewport.h, viewport.w]);

  // Click any open background space to call Mochi right over to that spot
  useEffect(() => {
    const onGlobalClick = (e: MouseEvent) => {
      if (e.button !== 0 || isDragging || skipNextClickRef.current) return;
      const el = e.target as HTMLElement | null;
      if (!el) return;
      // Only move when clicking empty non-interactive space
      if (
        el.closest(
          'button, a, input, textarea, select, label, summary, [role="dialog"], [role="button"], [role="checkbox"], [role="tab"], [role="menu"], [draggable="true"], canvas',
        )
      ) {
        return;
      }
      // Also avoid hijacking text selection
      if (window.getSelection()?.toString()) return;

      const destX = e.clientX - boxSize.w / 2;
      const destY = e.clientY - boxSize.h * 0.72;
      walkToSpot({ x: destX, y: destY }, true);
    };

    document.addEventListener('click', onGlobalClick);
    return () => document.removeEventListener('click', onGlobalClick);
  }, [boxSize.h, boxSize.w, isDragging, walkToSpot]);

  useEffect(() => {
    return () => {
      if (walkTimerRef.current) window.clearTimeout(walkTimerRef.current);
      if (petHoverRef.current) window.clearTimeout(petHoverRef.current);
    };
  }, []);

  const showRug = activeDecor.includes('rug');
  const showPlant = activeDecor.includes('plant');
  const showStars = activeDecor.includes('stars');

  const pad = isMobile ? VIEWPORT_PAD_MOBILE : VIEWPORT_PAD_DESKTOP;
  const maxX = Math.max(pad, viewport.w - boxSize.w - pad);
  const maxY = Math.max(BUBBLE_RESERVE_TOP, viewport.h - boxSize.h - pad);

  const targetX = Math.max(
    pad,
    Math.min(maxX, pos.x + (isMobile || isDragging ? 0 : wanderOffset.x)),
  );
  const targetY = Math.max(
    BUBBLE_RESERVE_TOP,
    Math.min(maxY, pos.y + (isMobile || isDragging ? 0 : wanderOffset.y)),
  );
  const bubbleAlignRight = targetX + boxSize.w * 0.5 > viewport.w * 0.5;

  const handlePointerEnter = () => {
    if (isDragging) return;
    if (petHoverRef.current) window.clearTimeout(petHoverRef.current);
    petHoverRef.current = window.setTimeout(() => setIsPetting(true), 420);
  };

  const handlePointerLeave = () => {
    if (petHoverRef.current) window.clearTimeout(petHoverRef.current);
    setIsPetting(false);
  };

  const handleDragStart = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    if (petHoverRef.current) window.clearTimeout(petHoverRef.current);
    setIsPetting(false);
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      active: true,
      moved: false,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPosX: targetX,
      startPosY: targetY,
    };
  };

  const handleDragMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current;
    if (!drag || !drag.active || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dx, dy) > 6) {
      drag.moved = true;
      setIsDragging(true);
    }
    if (drag.moved) {
      const clampedX = Math.max(pad, Math.min(maxX, drag.startPosX + dx));
      const clampedY = Math.max(BUBBLE_RESERVE_TOP, Math.min(maxY, drag.startPosY + dy));
      prevPosRef.current = { x: clampedX, y: clampedY };
      setPos({ x: clampedX, y: clampedY });
    }
  };

  const handleDragEnd = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current;
    if (!drag || !drag.active || drag.pointerId !== e.pointerId) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const wasMoved = drag.moved;
    dragStateRef.current = null;
    setIsDragging(false);

    if (wasMoved) {
      skipNextClickRef.current = true;
      window.setTimeout(() => {
        skipNextClickRef.current = false;
      }, 80);
      savedPositionsRef.current = {
        ...savedPositionsRef.current,
        [activeTab]: prevPosRef.current,
      };
      savePositions(savedPositionsRef.current);
      say('Ooh, cozy spot!', 1800);
    }
  };

  const handleMochiClick = () => {
    if (skipNextClickRef.current) return;
    petMochi();
  };

  return (
    <motion.div
      className="fixed top-0 left-0 z-40 pointer-events-none"
      initial={false}
      animate={{ x: targetX, y: targetY }}
      transition={
        isDragging
          ? { duration: 0 }
          : {
              type: 'spring',
              stiffness: mode === 'running' ? 140 : 95,
              damping: 22,
              mass: 0.95,
            }
      }
      aria-live="polite"
    >
      <div
        ref={widgetRef}
        className="relative flex flex-col items-center w-max max-w-[min(224px,calc(100vw-24px))]"
      >
        {/* Speech bubble cleanly above ears/stars so it never overlaps Mochi's face */}
        <AnimatePresence>
          {speech && (
            <motion.div
              key={speech}
              initial={{ opacity: 0, y: 8, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.95 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className={`absolute bottom-full mb-3 max-w-[216px] w-max rounded-[16px] bg-[#fff] border-2 border-[#141414] px-3 py-2 text-[#141414] pointer-events-none ${
                bubbleAlignRight ? 'right-0' : 'left-0'
              }`}
              style={{ boxShadow: '0 4px 12px rgba(20, 20, 20, 0.1)' }}
            >
              <span className="font-hand text-[17px] leading-[1.18] block">{speech}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Optional paper stars hanging above Mochi */}
        {showStars && !isMobile && (
          <svg
            width={64}
            height={20}
            viewBox="0 0 64 22"
            aria-hidden="true"
            className="pointer-events-none mb-0.5 shrink-0"
          >
            <path
              d="M12 0 V8 M32 0 V12 M52 0 V6"
              stroke="#4A3B3F"
              strokeWidth={1.2}
              strokeDasharray="2 2"
            />
            <circle cx={12} cy={10} r={3.5} fill="#F5D867" stroke="#4A3B3F" strokeWidth={1.4} />
            <circle cx={32} cy={14} r={4} fill="#F5B8DA" stroke="#4A3B3F" strokeWidth={1.4} />
            <circle cx={52} cy={8} r={3.2} fill="#B6CBEA" stroke="#4A3B3F" strokeWidth={1.4} />
          </svg>
        )}

        {/* Kitten stage */}
        <div className="relative flex items-end justify-center shrink-0">
          {mode === 'sleeping' && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-1 right-2 font-pixel text-[15px] text-[#4A3B3F] z-10"
            >
              <span className="mochi-zzz inline-block">z</span>
              <span className="mochi-zzz mochi-zzz--delay inline-block ml-1 text-[12px]">
                Z
              </span>
            </div>
          )}

          {(isPetting || mode === 'happy' || mode === 'playing') && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-2 left-1/2 -translate-x-1/2 flex gap-2 z-10"
            >
              <span className="mochi-particle-heart text-[#e07ab5] text-[14px]">♥</span>
              <span className="mochi-particle-star text-[#F5D867] text-[13px]">✦</span>
            </div>
          )}

          {showPlant && !isMobile && (
            <svg
              width={26}
              height={32}
              viewBox="0 0 32 40"
              aria-hidden="true"
              className="pointer-events-none -mr-2 mb-1.5 shrink-0"
            >
              <path
                d="M16 20 Q8 10 12 4 Q18 10 16 20 Z"
                fill="#9BAE64"
                stroke="#4A3B3F"
                strokeWidth={1.8}
              />
              <path
                d="M16 20 Q24 12 22 6 Q16 11 16 20 Z"
                fill="#9BAE64"
                stroke="#4A3B3F"
                strokeWidth={1.8}
              />
              <path
                d="M9 21 H23 L21 35 H11 Z"
                fill="#F5B8DA"
                stroke="#4A3B3F"
                strokeWidth={1.8}
                strokeLinejoin="round"
              />
            </svg>
          )}

          <button
            type="button"
            onClick={handleMochiClick}
            onPointerDown={handleDragStart}
            onPointerMove={handleDragMove}
            onPointerUp={handleDragEnd}
            onPointerCancel={handleDragEnd}
            onPointerEnter={handlePointerEnter}
            onPointerLeave={handlePointerLeave}
            aria-label="Pet or drag Mochi kitten"
            title="Click to pet · Drag to place anywhere · Click empty space to call Mochi"
            className="pointer-events-auto bg-transparent border-0 p-0 rounded-[24px] focus-visible:outline-[#8a2b63] touch-none"
            style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
          >
            <MochiKitten
              mode={mode}
              playActivity={playActivity}
              facing={facing}
              isPetting={isPetting}
              equippedAccessory={equippedAccessory}
              equippedOutfit={equippedOutfit}
              isStudying={isStudying || activeTab === 'Study'}
              compact={isMobile}
              tabHidden={tabHidden}
              moveSpeedRef={moveSpeedRef}
            />
          </button>
        </div>

        {/* Woven mat under paws */}
        {showRug && (
          <div
            aria-hidden="true"
            className="-mt-2 rounded-full bg-[#F5B8DA] border-2 border-[#4A3B3F]/75 pointer-events-none shrink-0"
            style={{ width: isMobile ? 74 : 116, height: isMobile ? 10 : 14 }}
          />
        )}
      </div>
    </motion.div>
  );
}
