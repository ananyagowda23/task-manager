import { useEffect, useId, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  DURATION_PRESETS,
  FOCUS_MODES,
  type FocusModeDef,
  type FocusModeId,
  type StudySessionRecord,
  type TimerStatus,
} from '../hooks/useStudyTimer';
import type { StudySoundMode } from '../utils/studyAudio';

const ENCOURAGEMENTS = [
  'Mochi is so proud of you!',
  'Take a gentle stretch & sip some water.',
  'Lovely steady focus today.',
  'One calm session at a time!',
] as const;

function getClockParts(totalSeconds: number): { hrs: string | null; mins: string; secs: string } {
  const s = Math.max(0, Math.ceil(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return { hrs: h > 0 ? String(h) : null, mins: pad(m), secs: pad(sec) };
}

function formatDurationShort(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem === 0 ? `${hrs}h` : `${hrs}h ${rem}m`;
}

function ClockDisplay({
  totalSeconds,
  className = '',
  fontSize,
  running = false,
}: {
  totalSeconds: number;
  className?: string;
  fontSize: string;
  running?: boolean;
}) {
  const { hrs, mins, secs } = getClockParts(totalSeconds);
  return (
    <span
      className={`font-display study-hero-digits inline-flex items-center justify-center whitespace-nowrap leading-none ${
        running ? 'study-hero-digits--running' : ''
      } ${className}`}
      style={{ fontSize }}
      aria-live="off"
    >
      {hrs !== null && (
        <>
          <span>{hrs}</span>
          <span
            aria-hidden="true"
            className="inline-block px-[0.06em] opacity-80"
            style={{ transform: 'translateY(-0.07em)' }}
          >
            :
          </span>
        </>
      )}
      <span>{mins}</span>
      <span
        aria-hidden="true"
        className="inline-block px-[0.06em] opacity-80"
        style={{ transform: 'translateY(-0.07em)' }}
      >
        :
      </span>
      <span>{secs}</span>
    </span>
  );
}

function SoundIcon({ mode }: { mode: StudySoundMode }) {
  if (mode === 'off') {
    return (
      <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11 5L6 9H2v6h4l5 4V5z" />
        <line x1={23} y1={9} x2={17} y2={15} />
        <line x1={17} y1={9} x2={23} y2={15} />
      </svg>
    );
  }
  if (mode === 'tick') {
    return (
      <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx={12} cy={12} r={9} />
        <polyline points="12 7 12 12 15.5 14" />
      </svg>
    );
  }
  return (
    <svg width={15} height={15} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20 16.2A4.5 4.5 0 0 0 17.5 8h-1.8A7 7 0 1 0 4 14.9" />
      <line x1={8} y1={19} x2={8} y2={21} />
      <line x1={12} y1={17} x2={12} y2={21} />
      <line x1={16} y1={19} x2={16} y2={21} />
    </svg>
  );
}

const SOUND_LABEL: Record<StudySoundMode, string> = {
  off: 'Sound off (click for soft tick)',
  tick: 'Soft tick on (click for gentle rain)',
  rain: 'Gentle rain on (click to mute)',
};

function HeroProgressStage({
  progress,
  status,
  remainingSec,
  targetMin,
  activeMode,
  gradId,
}: {
  progress: number;
  status: TimerStatus;
  remainingSec: number;
  targetMin: number;
  activeMode: FocusModeDef;
  gradId: string;
}) {
  const clamped = Math.max(0, Math.min(1, progress));
  const running = status === 'running';
  const hasHours = remainingSec >= 3600;
  const pct = Math.round(clamped * 100);

  return (
    <div
      className="relative w-full rounded-[20px] px-3 py-5 sm:py-6 flex flex-col items-center justify-center gap-1.5 overflow-hidden"
      style={{
        background: 'rgba(255, 253, 251, 0.78)',
        boxShadow: running
          ? `inset 0 1px 0 rgba(255,255,255,0.9), 0 8px 22px ${activeMode.ringTo}2E`
          : 'inset 0 1px 0 rgba(255,255,255,0.85), 0 4px 14px rgba(56, 92, 144, 0.08)',
      }}
    >
      {/* Gentle running ambient halo */}
      {running && (
        <span
          aria-hidden="true"
          className="study-ring-halo pointer-events-none absolute inset-0"
          style={{
            background: `radial-gradient(ellipse at center, ${activeMode.ringFrom}28 0%, transparent 72%)`,
          }}
        />
      )}

      {/* Animated pastel-gradient rounded progress ring tracing the hero frame */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full"
        width="100%"
        height="100%"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={activeMode.ringFrom} />
            <stop offset="100%" stopColor={activeMode.ringTo} />
          </linearGradient>
        </defs>
        <rect
          x={2.5}
          y={2.5}
          rx={18}
          fill="none"
          stroke="rgba(182, 203, 234, 0.48)"
          strokeWidth={4}
          style={{ width: 'calc(100% - 5px)', height: 'calc(100% - 5px)' }}
        />
        <rect
          x={2.5}
          y={2.5}
          rx={18}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={4.5}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray={100}
          strokeDashoffset={100 - clamped * 100}
          style={{
            width: 'calc(100% - 5px)',
            height: 'calc(100% - 5px)',
            transition: running
              ? 'stroke-dashoffset 0.25s linear'
              : 'stroke-dashoffset 0.45s ease',
          }}
        />
      </svg>

      {/* Hero Orbitron 800 Countdown */}
      <div className="relative z-10 w-full flex items-center justify-center overflow-hidden">
        <ClockDisplay
          totalSeconds={remainingSec}
          running={running}
          fontSize={hasHours ? 'clamp(34px, 3.8vw, 56px)' : 'clamp(48px, 5.7vw, 84px)'}
        />
      </div>

      {/* Subtle supporting status line */}
      <div className="relative z-10 flex items-center gap-2 text-[12px] sm:text-[13px] font-semibold">
        <span style={{ color: activeMode.accent }}>
          {status === 'paused'
            ? 'Paused'
            : status === 'running'
              ? `${activeMode.label}`
              : `${targetMin} min · ${activeMode.label.toLowerCase()}`}
        </span>
        {clamped > 0 && (
          <span className="rounded-[99px] bg-[#E8F1FC] px-2 py-[1px] text-[11px] font-bold text-[#28486B] tabular-nums">
            {pct}%
          </span>
        )}
      </div>
    </div>
  );
}

interface OverlayRingProps {
  size: number;
  strokeWidth: number;
  progress: number;
  status: TimerStatus;
  remainingSec: number;
  activeMode: FocusModeDef;
  gradId: string;
}

function OverlayTimerRing({
  size,
  strokeWidth,
  progress,
  status,
  remainingSec,
  activeMode,
  gradId,
}: OverlayRingProps) {
  const radius = (size - strokeWidth - 6) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(1, progress));
  const dashOffset = circumference * (1 - clamped);
  const angleRad = (clamped * 360 - 90) * (Math.PI / 180);
  const tipX = center + radius * Math.cos(angleRad);
  const tipY = center + radius * Math.sin(angleRad);
  const running = status === 'running';
  const hasHours = remainingSec >= 3600;

  return (
    <div
      className="relative flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      {running && (
        <span
          aria-hidden="true"
          className="study-ring-halo pointer-events-none absolute inset-[8px] rounded-full"
          style={{
            background: `radial-gradient(circle, ${activeMode.ringFrom}35 0%, transparent 72%)`,
          }}
        />
      )}

      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={activeMode.ringFrom} />
            <stop offset="100%" stopColor={activeMode.ringTo} />
          </linearGradient>
        </defs>

        <circle cx={center} cy={center} r={radius - 6} fill="rgba(255, 253, 251, 0.8)" />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="rgba(182, 203, 234, 0.45)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${center} ${center})`}
          style={{
            transition: running ? 'stroke-dashoffset 0.25s linear' : 'stroke-dashoffset 0.45s ease',
          }}
        />

        {clamped > 0.008 && clamped < 1 && (
          <circle
            cx={tipX}
            cy={tipY}
            r={strokeWidth * 0.62}
            fill="#FFFFFF"
            stroke={activeMode.ringTo}
            strokeWidth={2}
            style={{
              transition: running ? 'cx 0.25s linear, cy 0.25s linear' : 'cx 0.45s ease, cy 0.45s ease',
            }}
          />
        )}
      </svg>

      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
        <ClockDisplay
          totalSeconds={remainingSec}
          running={running}
          fontSize={hasHours ? 'clamp(34px, 5vw, 48px)' : 'clamp(46px, 7vw, 60px)'}
        />
        <span
          className="mt-2 text-[14px] font-semibold leading-none"
          style={{ color: activeMode.accent }}
        >
          {status === 'paused'
            ? 'paused'
            : status === 'running'
              ? `${Math.round(clamped * 100)}% complete`
              : status === 'completed'
                ? 'done!'
                : activeMode.shortLabel.toLowerCase()}
        </span>
      </div>
    </div>
  );
}

export interface StudyTimerCardProps {
  mode: FocusModeId;
  activeMode: FocusModeDef;
  status: TimerStatus;
  running: boolean;
  paused: boolean;
  completed: boolean;
  targetMin: number;
  elapsedSec: number;
  remainingSec: number;
  progress: number;
  soundMode: StudySoundMode;
  lastCompleted: StudySessionRecord | null;
  todayStats: {
    completedCount: number;
    completedSec: number;
    totalTodaySec: number;
    goalMin: number;
    goalPct: number;
  };
  focusOverlayOpen: boolean;
  onSetFocusOverlayOpen: (open: boolean) => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
  onSetMode: (mode: FocusModeId) => void;
  onSetDurationMinutes: (minutes: number) => void;
  onCycleSoundMode: () => void;
}

export function StudyTimerCard({
  mode,
  activeMode,
  status,
  running,
  paused,
  completed,
  targetMin,
  elapsedSec,
  remainingSec,
  progress,
  soundMode,
  lastCompleted,
  todayStats,
  focusOverlayOpen,
  onSetFocusOverlayOpen,
  onStart,
  onPause,
  onResume,
  onReset,
  onSetMode,
  onSetDurationMinutes,
  onCycleSoundMode,
}: StudyTimerCardProps) {
  const uid = useId().replace(/:/g, '');
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [customInput, setCustomInput] = useState(String(targetMin));

  useEffect(() => {
    setConfirmingReset(false);
  }, [status]);

  useEffect(() => {
    if (!focusOverlayOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onSetFocusOverlayOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [focusOverlayOpen, onSetFocusOverlayOpen]);

  const handleResetClick = () => {
    if (elapsedSec >= 5 && !confirmingReset) {
      setConfirmingReset(true);
      return;
    }
    setConfirmingReset(false);
    onReset();
  };

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(customInput, 10);
    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 180) {
      onSetDurationMinutes(parsed);
      setShowCustom(false);
    }
  };

  const statusBadge = running
    ? { label: 'Focusing', bg: '#FFFDFB', color: activeMode.accent, dot: true }
    : paused
      ? { label: 'Paused', bg: '#FFF4E2', color: '#7A541C', dot: false }
      : completed
        ? { label: 'Done!', bg: '#FCE8F2', color: '#8A2B63', dot: false }
        : { label: 'Ready', bg: 'rgba(255,253,251,0.72)', color: '#334E6D', dot: false };

  const encouragement =
    ENCOURAGEMENTS[(todayStats.completedCount + Math.floor(targetMin)) % ENCOURAGEMENTS.length];

  const primaryAction = () => {
    if (running) return { label: 'Pause', onClick: onPause, bg: '#8A2B63' };
    if (paused) return { label: 'Resume', onClick: onResume, bg: '#10233D' };
    return { label: completed ? 'Start again' : 'Start focus', onClick: onStart, bg: '#10233D' };
  };

  const btn = primaryAction();

  return (
    <>
      <motion.section
        className="room-timer-card room-card"
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.38, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
        style={{
          boxShadow: running
            ? `0 0 0 2px ${activeMode.ringTo}99, 0 8px 22px rgba(68, 102, 152, 0.2)`
            : undefined,
        }}
        aria-label="Study timer focus station"
      >
        {/* Subtle decorative twinkling stars */}
        <svg
          aria-hidden="true"
          width={56}
          height={48}
          viewBox="0 0 56 48"
          className="pointer-events-none absolute top-1 right-1 opacity-65"
        >
          <path
            d="M38 7l1.5 4.4L44 13l-4.5 1.5L38 19l-1.5-4.5L32 13l4.5-1.6L38 7z"
            fill="#FFFDFB"
            className="study-twinkle"
          />
          <circle cx={49} cy={24} r={2} fill="#F5B8DA" />
          <circle cx={22} cy={12} r={1.6} fill="#FFFDFB" />
        </svg>

        {/* Top header bar */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="m-0 text-[16px] sm:text-[17px] font-semibold text-[#1A2F45] whitespace-nowrap">
              Study timer
            </h2>
            <span
              className="inline-flex items-center gap-1 rounded-[99px] px-2 py-[2px] text-[12px] font-semibold whitespace-nowrap border border-white/60"
              style={{ backgroundColor: statusBadge.bg, color: statusBadge.color }}
            >
              {statusBadge.dot && (
                <span
                  aria-hidden="true"
                  className="study-dot inline-block w-[6px] h-[6px] rounded-full"
                  style={{ backgroundColor: activeMode.ringTo }}
                />
              )}
              {statusBadge.label}
            </span>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onCycleSoundMode}
              aria-label={SOUND_LABEL[soundMode]}
              title={SOUND_LABEL[soundMode]}
              className="w-[30px] h-[30px] rounded-full border border-white/70 flex items-center justify-center transition-colors hover:bg-white cursor-pointer"
              style={{
                backgroundColor: soundMode === 'off' ? 'rgba(255,253,251,0.58)' : '#FFFDFB',
                color: soundMode === 'off' ? '#496380' : activeMode.accent,
              }}
            >
              <SoundIcon mode={soundMode} />
            </button>
            <button
              type="button"
              onClick={() => onSetFocusOverlayOpen(true)}
              aria-label="Open distraction-free focus mode"
              title="Distraction-free focus room"
              className="w-[30px] h-[30px] rounded-full border border-white/70 bg-[#FFFDFB]/60 hover:bg-white text-[#2E4863] flex items-center justify-center transition-colors cursor-pointer"
            >
              <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="15 3 21 3 21 9" />
                <polyline points="9 21 3 21 3 15" />
                <line x1={21} y1={3} x2={14} y2={10} />
                <line x1={3} y1={21} x2={10} y2={14} />
              </svg>
            </button>
          </div>
        </div>

        {/* Focus Mode pills */}
        <div
          className="relative z-10 grid grid-cols-4 gap-1"
          role="group"
          aria-label="Focus mode"
        >
          {FOCUS_MODES.map((m) => {
            const active = m.id === mode;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onSetMode(m.id)}
                title={`${m.label} (${m.defaultMinutes} min) — ${m.tagline}`}
                aria-pressed={active}
                className="rounded-[99px] py-1 px-1.5 text-[12px] font-semibold transition-all cursor-pointer truncate border"
                style={{
                  backgroundColor: active ? m.badgeBg : 'rgba(255,253,251,0.48)',
                  borderColor: active ? m.ringTo : 'rgba(255,255,255,0.55)',
                  color: active ? m.accent : '#37506A',
                }}
              >
                {m.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Hero Centerpiece Stage + Controls Below */}
        <AnimatePresence mode="wait">
          {completed ? (
            <motion.div
              key="study-completed-view"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
              className="relative z-10 rounded-[20px] bg-[#FFFDFB]/88 border border-white px-4 py-5 text-center space-y-2.5"
            >
              <div className="flex justify-center" aria-hidden="true">
                <motion.svg
                  width={42}
                  height={42}
                  viewBox="0 0 36 36"
                  initial={{ rotate: -14, scale: 0.7 }}
                  animate={{ rotate: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 16 }}
                >
                  <circle cx={18} cy={18} r={16} fill="#FCE8F2" stroke="#E07AB5" strokeWidth={1.6} />
                  <path
                    d="M18 8l2.2 5.4 5.8.5-4.4 3.8 1.3 5.7L18 20.3l-4.9 3.1 1.3-5.7-4.4-3.8 5.8-.5L18 8z"
                    fill="#F5D867"
                    stroke="#4A3B3F"
                    strokeWidth={1.3}
                    strokeLinejoin="round"
                  />
                </motion.svg>
              </div>
              <div>
                <p className="m-0 font-display text-[26px] font-extrabold text-[#10233D] leading-tight">
                  {formatDurationShort(lastCompleted?.durationSec ?? targetMin * 60)} focused!
                </p>
                <p className="m-0 mt-1 font-hand text-[18px] text-[#8A2B63] leading-tight">
                  {encouragement}
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 pt-0.5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.96 }}
                  onClick={onStart}
                  className="rounded-[99px] bg-[#10233D] text-white px-5 py-2 text-[13px] font-semibold border-0 cursor-pointer hover:opacity-90"
                >
                  Start another
                </motion.button>
                <button
                  type="button"
                  onClick={onReset}
                  className="rounded-[99px] bg-white border border-[#B8CEE8] text-[#2A425B] px-3.5 py-2 text-[13px] font-medium cursor-pointer hover:bg-[#F5F9FF]"
                >
                  Adjust
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="study-active-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="relative z-10 flex flex-col gap-2.5"
            >
              {/* Dominant Hero Countdown Frame */}
              <HeroProgressStage
                progress={progress}
                status={status}
                remainingSec={remainingSec}
                targetMin={targetMin}
                activeMode={activeMode}
                gradId={`${uid}-frame-card`}
              />

              {/* Controls neatly organized below timer */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <motion.button
                    type="button"
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={btn.onClick}
                    className="min-h-[38px] px-5 rounded-[99px] border-0 text-[13px] font-semibold text-white cursor-pointer transition-opacity hover:opacity-92 shadow-sm"
                    style={{ backgroundColor: btn.bg }}
                  >
                    {btn.label}
                  </motion.button>

                  {elapsedSec > 0 && !confirmingReset && (
                    <button
                      type="button"
                      onClick={handleResetClick}
                      className="rounded-[99px] px-3 py-1.5 text-[12px] font-semibold bg-[#FFFDFB]/65 hover:bg-white text-[#2A425B] border border-white/75 cursor-pointer transition-colors"
                    >
                      Reset
                    </button>
                  )}

                  {confirmingReset && (
                    <div className="inline-flex items-center gap-1 rounded-[99px] bg-[#FFF4E2] border border-[#E6C59C] px-2.5 py-1 text-[11px] font-semibold text-[#6E3B16]">
                      <span>Reset?</span>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmingReset(false);
                          onReset();
                        }}
                        className="rounded-[99px] bg-[#8A2B63] text-white px-2 py-0.5 border-0 cursor-pointer text-[11px]"
                      >
                        Yes
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmingReset(false)}
                        className="rounded-[99px] bg-white text-[#3F2E24] px-2 py-0.5 border border-[#E0C3A4] cursor-pointer text-[11px]"
                      >
                        No
                      </button>
                    </div>
                  )}
                </div>

                {/* Preset durations tucked cleanly on the right when idle */}
                {status === 'idle' && (
                  <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Session duration">
                    {DURATION_PRESETS.map((mins) => {
                      const selected = targetMin === mins;
                      return (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => {
                            onSetDurationMinutes(mins);
                            setCustomInput(String(mins));
                            setShowCustom(false);
                          }}
                          aria-pressed={selected}
                          className="rounded-[99px] px-2 py-[4px] text-[12px] font-semibold border transition-all cursor-pointer tabular-nums"
                          style={{
                            backgroundColor: selected ? '#10233D' : 'rgba(255,253,251,0.68)',
                            borderColor: selected ? '#10233D' : 'rgba(255,255,255,0.75)',
                            color: selected ? '#FFFFFF' : '#263F59',
                          }}
                        >
                          {mins}m
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setShowCustom((v) => !v)}
                      aria-expanded={showCustom}
                      title="Custom minutes"
                      className="rounded-[99px] px-2 py-[4px] text-[12px] font-semibold border border-white/75 bg-[#FFFDFB]/65 text-[#263F59] hover:bg-white cursor-pointer"
                    >
                      {showCustom ? '×' : '+'}
                    </button>
                  </div>
                )}
              </div>

              {status === 'idle' && showCustom && (
                <form onSubmit={handleCustomSubmit} className="flex items-center justify-end gap-1.5">
                  <label htmlFor={`${uid}-custom-min`} className="text-[12px] font-medium text-[#2A425B]">
                    Minutes (1–180):
                  </label>
                  <input
                    id={`${uid}-custom-min`}
                    type="number"
                    min={1}
                    max={180}
                    value={customInput}
                    onChange={(e) => setCustomInput(e.target.value)}
                    className="w-[62px] rounded-[99px] border border-[#96B3DB] bg-white px-2.5 py-0.5 text-[12px] font-semibold text-[#10233D] tabular-nums focus:outline-none focus:ring-2 focus:ring-[#5A9BD8]"
                  />
                  <button
                    type="submit"
                    className="rounded-[99px] bg-[#10233D] text-white px-3 py-0.5 text-[12px] font-semibold border-0 cursor-pointer"
                  >
                    Set
                  </button>
                </form>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Compact Daily Study Tracking Summary */}
        <div className="relative z-10 rounded-[14px] bg-[#FFFDFB]/78 border border-white/80 px-3 py-2 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[12px] sm:text-[13px]">
            <span className="font-semibold text-[#1E354D] tabular-nums">
              Today: {formatDurationShort(todayStats.totalTodaySec)}
              <span className="font-normal text-[#46617E]">
                {' '}· {todayStats.completedCount}{' '}
                {todayStats.completedCount === 1 ? 'session' : 'sessions'}
              </span>
            </span>
            <span
              className="font-pixel text-[13px] font-medium whitespace-nowrap"
              style={{ color: activeMode.accent }}
            >
              {todayStats.goalPct}% of {Math.round(todayStats.goalMin / 60)}h
            </span>
          </div>
          <div className="h-[6px] rounded-[99px] bg-[#E3EDF9] overflow-hidden">
            <motion.div
              className="h-full rounded-[99px]"
              initial={false}
              animate={{ width: `${todayStats.goalPct}%` }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              style={{
                background: `linear-gradient(90deg, ${activeMode.ringFrom} 0%, ${activeMode.ringTo} 100%)`,
              }}
            />
          </div>
        </div>
      </motion.section>

      {/* Distraction-free Focus Room Overlay (preserves exact live session!) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {focusOverlayOpen && (
              <motion.div
                key="focus-room-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="fixed inset-0 z-[90] flex items-center justify-center p-5"
                style={{
                  background:
                    'linear-gradient(155deg, rgba(212,226,246,0.97) 0%, rgba(182,203,234,0.98) 55%, rgba(235,214,232,0.97) 100%)',
                }}
                role="dialog"
                aria-modal="true"
                aria-label="Distraction-free focus room"
              >
                <motion.div
                  initial={{ scale: 0.94, y: 14 }}
                  animate={{ scale: 1, y: 0 }}
                  exit={{ scale: 0.95, y: 10 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="relative w-full max-w-[460px] rounded-[28px] bg-[#FFFDFB]/88 border border-white px-7 py-7 text-center shadow-[0_20px_60px_rgba(52,82,124,0.2)] space-y-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="rounded-[99px] px-3 py-1 text-[13px] font-semibold"
                      style={{ backgroundColor: activeMode.badgeBg, color: activeMode.accent }}
                    >
                      {activeMode.label}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={onCycleSoundMode}
                        aria-label={SOUND_LABEL[soundMode]}
                        title={SOUND_LABEL[soundMode]}
                        className="rounded-[99px] border border-[#C6D8EE] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#2A425B] flex items-center gap-1.5 cursor-pointer hover:bg-[#F3F8FF]"
                      >
                        <SoundIcon mode={soundMode} />
                        <span className="capitalize">{soundMode}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetFocusOverlayOpen(false)}
                        className="rounded-[99px] border border-[#C6D8EE] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#1A2F45] cursor-pointer hover:bg-[#F3F8FF]"
                      >
                        Exit
                      </button>
                    </div>
                  </div>

                  <p className="m-0 font-hand text-[22px] text-[#355376] leading-tight">
                    {completed ? encouragement : activeMode.tagline}
                  </p>

                  <div className="flex justify-center">
                    <OverlayTimerRing
                      size={276}
                      strokeWidth={12}
                      progress={progress}
                      status={status}
                      remainingSec={remainingSec}
                      activeMode={activeMode}
                      gradId={`${uid}-ring-overlay`}
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={btn.onClick}
                      className="min-h-[46px] px-7 rounded-[99px] border-0 text-[15px] font-semibold text-white cursor-pointer shadow-sm"
                      style={{ backgroundColor: btn.bg }}
                    >
                      {completed ? 'Start another' : btn.label}
                    </motion.button>

                    {elapsedSec > 0 && !completed && !confirmingReset && (
                      <button
                        type="button"
                        onClick={handleResetClick}
                        className="min-h-[46px] px-4 rounded-[99px] bg-[#EDF4FC] border border-[#C2D5EC] text-[#2A425B] text-[14px] font-semibold cursor-pointer hover:bg-[#E1ECFA]"
                      >
                        Reset
                      </button>
                    )}

                    {confirmingReset && (
                      <div className="inline-flex items-center gap-1.5 rounded-[99px] bg-[#FFF4E2] border border-[#E6C59C] px-3 py-2 text-[13px] font-semibold text-[#6E3B16]">
                        <span>Reset timer?</span>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmingReset(false);
                            onReset();
                          }}
                          className="rounded-[99px] bg-[#8A2B63] text-white px-2.5 py-0.5 border-0 cursor-pointer"
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmingReset(false)}
                          className="rounded-[99px] bg-white text-[#3F2E24] px-2.5 py-0.5 border border-[#E0C3A4] cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="m-0 text-[13px] text-[#4C6684] tabular-nums">
                    Today: {formatDurationShort(todayStats.totalTodaySec)} · {todayStats.completedCount}{' '}
                    {todayStats.completedCount === 1 ? 'session' : 'sessions'} · {todayStats.goalPct}% of{' '}
                    {Math.round(todayStats.goalMin / 60)}h goal
                  </p>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
