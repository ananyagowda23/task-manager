import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { NAV_TABS, type NavTab } from '../data/homeData';
import { EXPO_EASE, SPRING_SNAPPY } from './motion/MotionPrimitives';

interface SidebarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

export function Sidebar({ activeTab, onSelectTab }: SidebarProps) {
  const { user, profile, syncStatus, setAuthModalOpen } = useAuth();
  return (
    <motion.nav
      aria-label="Tabs"
      className="room-sidebar"
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.44, ease: EXPO_EASE }}
    >
      <div className="px-[10px] pb-[20px]">
        <div className="font-script text-[28px] leading-[1.58] pb-1 text-[#221620]">
          my room ✿
        </div>
        <div className="font-hand text-[12px] uppercase tracking-[0.18em] leading-[1.4] text-[#8A2B63] mt-1">
          a cozy corner
        </div>
      </div>

      {NAV_TABS.map((name) => {
        const isActive = activeTab === name;
        return (
          <button
            key={name}
            type="button"
            onClick={() => onSelectTab(name)}
            aria-current={isActive ? 'page' : undefined}
            className="room-nav-btn flex items-center justify-between"
            style={{
              color: isActive ? '#1C141A' : '#4E3947',
              fontWeight: isActive ? 600 : 500,
            }}
          >
            {isActive && (
              <motion.span
                layoutId="activeNavPill"
                className="absolute inset-0 rounded-[14px] bg-white/92 border border-white shadow-[0_6px_16px_rgba(74,42,60,0.09),inset_0_1px_0_rgba(255,255,255,1)]"
                transition={SPRING_SNAPPY}
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">{name}</span>
            {isActive && (
              <span
                aria-hidden="true"
                className="relative z-10 w-1.5 h-1.5 rounded-full bg-[#221620]"
              />
            )}
          </button>
        );
      })}

      <div className="mt-auto pt-4 border-t border-[#4A2A3C]/10">
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="w-full rounded-[14px] bg-white/55 hover:bg-white/85 border border-white/80 px-3 py-2.5 text-left text-[13px] font-semibold text-[#2E1F29] flex items-center gap-2 cursor-pointer transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]"
        >
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full shrink-0"
            style={{
              backgroundColor:
                syncStatus === 'connected'
                  ? '#7C9A51'
                  : syncStatus === 'syncing'
                    ? '#D99E28'
                    : user
                      ? '#E07AB5'
                      : 'rgba(74,42,60,0.3)',
            }}
          />
          <span className="truncate">
            {user ? profile?.display_name ?? user.email : 'Sign in to sync'}
          </span>
        </button>
      </div>
    </motion.nav>
  );
}
