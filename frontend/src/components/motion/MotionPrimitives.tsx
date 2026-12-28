import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

/**
 * Shared Baseline-inspired motion curves & spring presets.
 * Compositor-friendly (transform + opacity only) for integrated graphics.
 */
export const EXPO_EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const CURTAIN_EASE: [number, number, number, number] = [0.65, 0, 0.35, 1];

export const SPRING_GENTLE = { type: 'spring' as const, stiffness: 220, damping: 28, mass: 0.9 };
export const SPRING_SNAPPY = { type: 'spring' as const, stiffness: 420, damping: 32 };
export const SPRING_SHEET = { type: 'spring' as const, stiffness: 320, damping: 30, mass: 0.85 };
export const SPRING_SETTLE = { type: 'spring' as const, stiffness: 260, damping: 24 };

export const VIEWPORT_ONCE = { once: true, amount: 0.12 as const };

interface WordRevealProps {
  text: string;
  className?: string;
  wordClassName?: string;
  delay?: number;
  stagger?: number;
  duration?: number;
  /** When provided, drives animation explicitly (e.g. after IntroLoader); otherwise animates on mount / in-view. */
  ready?: boolean;
  inView?: boolean;
}

/**
 * Word-by-word clip-mask upward reveal.
 * Bottom padding inside each clip box prevents descenders (g, j, p, q, y) from clipping.
 */
export function WordReveal({
  text,
  className = '',
  wordClassName = '',
  delay = 0,
  stagger = 0.045,
  duration = 0.72,
  ready,
  inView = false,
}: WordRevealProps) {
  const words = text.trim().split(/\s+/);
  const controlled = typeof ready === 'boolean';

  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      {words.map((word, idx) => {
        const wordDelay = delay + idx * stagger;
        const transition = { delay: wordDelay, duration, ease: EXPO_EASE };
        return (
          <span
            key={`${word}-${idx}`}
            aria-hidden="true"
            className="inline-block overflow-hidden align-top pt-[0.06em] pb-[0.18em] -mb-[0.06em] mr-[0.26em] last:mr-0"
          >
            {inView ? (
              <motion.span
                className={`inline-block will-change-transform ${wordClassName}`}
                initial={{ y: '108%', opacity: 0 }}
                whileInView={{ y: '0%', opacity: 1 }}
                viewport={VIEWPORT_ONCE}
                transition={transition}
              >
                {word}
              </motion.span>
            ) : (
              <motion.span
                className={`inline-block will-change-transform ${wordClassName}`}
                initial={{ y: '108%', opacity: 0 }}
                animate={
                  controlled
                    ? ready
                      ? { y: '0%', opacity: 1 }
                      : { y: '108%', opacity: 0 }
                    : { y: '0%', opacity: 1 }
                }
                transition={transition}
              >
                {word}
              </motion.span>
            )}
          </span>
        );
      })}
    </span>
  );
}

interface ClipLineProps {
  text: string;
  ready?: boolean;
  inView?: boolean;
  delay?: number;
  duration?: number;
  className?: string;
}

/**
 * Single stacked-line clip-mask reveal for monumental headlines & taglines.
 */
export function ClipLine({
  text,
  ready = true,
  inView = false,
  delay = 0,
  duration = 0.92,
  className = '',
}: ClipLineProps) {
  const transition = { delay, duration, ease: EXPO_EASE };
  return (
    <span className="block overflow-hidden pt-[0.06em] pb-[0.16em]">
      {inView ? (
        <motion.span
          className={`block will-change-transform ${className}`}
          initial={{ y: '112%', opacity: 0 }}
          whileInView={{ y: '0%', opacity: 1 }}
          viewport={VIEWPORT_ONCE}
          transition={transition}
        >
          {text}
        </motion.span>
      ) : (
        <motion.span
          className={`block will-change-transform ${className}`}
          initial={{ y: '112%', opacity: 0 }}
          animate={ready ? { y: '0%', opacity: 1 } : { y: '112%', opacity: 0 }}
          transition={transition}
        >
          {text}
        </motion.span>
      )}
    </span>
  );
}

interface LineRevealProps {
  lines: string[];
  ready?: boolean;
  inView?: boolean;
  delay?: number;
  stagger?: number;
  duration?: number;
  lineClassName?: string;
}

/**
 * Stacked multi-line clip-mask reveal.
 */
export function LineReveal({
  lines,
  ready = true,
  inView = false,
  delay = 0,
  stagger = 0.11,
  duration = 0.88,
  lineClassName = '',
}: LineRevealProps) {
  return (
    <>
      {lines.map((line, idx) => (
        <ClipLine
          key={`${line}-${idx}`}
          text={line}
          ready={ready}
          inView={inView}
          delay={delay + idx * stagger}
          duration={duration}
          className={lineClassName}
        />
      ))}
    </>
  );
}

interface FadeRiseProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  y?: number;
  /** Use immediate mount animation for above-the-fold sections. */
  immediate?: boolean;
}

/**
 * Subtle fade-and-rise reveal for body blocks, KPI strips, and sections.
 * Triggers once to avoid repetitive re-animating on scroll.
 */
export function FadeRise({
  children,
  className = '',
  delay = 0,
  duration = 0.56,
  y = 18,
  immediate = false,
}: FadeRiseProps) {
  if (immediate) {
    return (
      <motion.div
        className={className}
        initial={{ opacity: 0, y }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay, duration, ease: EXPO_EASE }}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_ONCE}
      transition={{ delay, duration, ease: EXPO_EASE }}
    >
      {children}
    </motion.div>
  );
}

interface MotionArrowProps {
  size?: number;
  className?: string;
  strokeWidth?: number;
}

/**
 * Crisp arrow icon that glides gently right on parent `.group:hover` (fine pointers only).
 */
export function MotionArrow({ size = 18, className = '', strokeWidth = 2 }: MotionArrowProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`motion-arrow ${className}`}
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}
