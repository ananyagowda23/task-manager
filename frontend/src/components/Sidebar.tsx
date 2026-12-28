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
      <div className="px-[10px] pb-[18px]">
        <div className="font-script text-[28px] leading-[1.25] text-white">
          my room ✿
        </div>
        <div className="font-hand text-[17px] leading-[1.1] text-[#F5B8DA] mt-[2px]">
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
            className="room-nav-btn"
            style={{
              color: isActive ? '#141414' : '#fff',
              fontWeight: isActive ? 500 : 400,
            }}
          >
            {isActive && (
              <motion.span
                layoutId="activeNavPill"
                className="absolute inset-0 rounded-[14px] bg-[#F5B8DA]"
                transition={SPRING_SNAPPY}
                aria-hidden="true"
              />
            )}
            <span className="relative z-10">{name}</span>
          </button>
        );
      })}

      <div className="mt-auto pt-4 border-t border-white/15">
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="w-full rounded-[14px] bg-white/10 hover:bg-white/20 border-0 px-3 py-2.5 text-left text-[13px] font-medium text-white flex items-center gap-2 cursor-pointer transition-colors"
        >
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full shrink-0"
            style={{
              backgroundColor:
                syncStatus === 'connected'
                  ? '#9BAE64'
                  : syncStatus === 'syncing'
                    ? '#F5D867'
                    : user
                      ? '#E07AB5'
                      : 'rgba(255,255,255,0.4)',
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
