import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { NAV_TABS, type NavTab } from '../../data/homeData';
import { EXPO_EASE, SPRING_SNAPPY } from '../motion/MotionPrimitives';

interface FullscreenMenuProps {
  open: boolean;
  activeTab: NavTab;
  onClose: () => void;
  onSelectTab: (tab: NavTab) => void;
  onOpenShop: () => void;
  onOpenFocus: () => void;
}

export function FullscreenMenu({
  open,
  activeTab,
  onClose,
  onSelectTab,
  onOpenShop,
  onOpenFocus,
}: FullscreenMenuProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, open]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="editorial-fullscreen-menu"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.28, ease: EXPO_EASE }}
          className="fixed inset-0 z-[120] flex flex-col bg-[#141414] text-[#FFFDF8] p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Room navigation menu"
        >
          {/* Top bar */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <svg width={20} height={20} viewBox="0 0 24 24" aria-hidden="true">
                <circle cx={12} cy={7} r={3.4} fill="#F5B8DA" />
                <circle cx={17} cy={10.5} r={3.4} fill="#F5B8DA" />
                <circle cx={15} cy={16.5} r={3.4} fill="#F5B8DA" />
                <circle cx={9} cy={16.5} r={3.4} fill="#F5B8DA" />
                <circle cx={7} cy={10.5} r={3.4} fill="#F5B8DA" />
                <circle cx={12} cy={12} r={2.8} fill="#F5D867" />
              </svg>
              <span className="font-soft text-[14px] font-bold uppercase tracking-[0.22em]">
                Ananya’s Room
              </span>
            </div>

            <motion.button
              type="button"
              whileHover={{ rotate: 90 }}
              transition={SPRING_SNAPPY}
              onClick={onClose}
              aria-label="Close navigation menu"
              className="w-11 h-11 rounded-full bg-white/15 hover:bg-white/25 border-0 text-white flex items-center justify-center cursor-pointer"
            >
              <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </motion.button>
          </div>

          {/* Center oversized links */}
          <nav className="flex-1 flex flex-col justify-center gap-1.5 sm:gap-2 py-6" aria-label="Rooms">
            {NAV_TABS.map((tab, i) => {
              const active = tab === activeTab;
              return (
                <div key={tab} className="overflow-hidden pb-[0.08em]">
                  <motion.button
                    type="button"
                    initial={{ opacity: 0, y: '105%' }}
                    animate={{ opacity: 1, y: '0%' }}
                    transition={{
                      delay: 0.06 + i * 0.055,
                      duration: 0.55,
                      ease: EXPO_EASE,
                    }}
                    onClick={() => {
                      onSelectTab(tab);
                      onClose();
                    }}
                    className="group bg-transparent border-0 p-0 text-left flex items-center gap-4 cursor-pointer"
                  >
                    <span className="font-pixel text-[15px] text-[#F5B8DA]/70 tabular-nums w-8">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span
                      className="font-serif-editorial text-[38px] sm:text-[56px] font-bold leading-[1.06] tracking-[-0.02em] transition-colors"
                      style={{ color: active ? '#F5B8DA' : '#FFFDF8' }}
                    >
                      <span className="group-hover:text-[#F5B8DA] transition-colors">{tab}</span>
                    </span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full bg-[#F5D867] shrink-0"
                      />
                    )}
                  </motion.button>
                </div>
              );
            })}
          </nav>

          {/* Bottom quick actions */}
          <div className="border-t border-white/15 pt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFocus();
                }}
                className="rounded-full bg-[#F5B8DA] hover:bg-[#F5D867] text-[#141414] border-0 px-5 py-2.5 text-[13px] font-bold uppercase tracking-[0.08em] cursor-pointer transition-colors"
              >
                Open Focus Room →
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenShop();
                }}
                className="rounded-full bg-white/12 hover:bg-white/22 text-white border border-white/20 px-5 py-2.5 text-[13px] font-bold uppercase tracking-[0.08em] cursor-pointer transition-colors"
              >
                Mochi Shelf
              </button>
            </div>
            <span className="font-soft text-[13px] text-white/60">
              Press Esc to close
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
