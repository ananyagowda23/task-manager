import { useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface ConfettiBurstProps {
  triggerKey: number;
}

const COLORS = ['#F5B8DA', '#F5D867', '#B6CBEA', '#9BAE64', '#e07ab5'];

export function ConfettiBurst({ triggerKey }: ConfettiBurstProps) {
  const pieces = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: `${triggerKey}-${i}`,
        left: 18 + ((i * 37) % 64),
        dx: ((i % 2 === 0 ? 1 : -1) * (24 + (i * 11) % 65)),
        rotate: (i % 2 === 0 ? 1 : -1) * (120 + (i * 23) % 180),
        delay: (i % 5) * 0.04,
        color: COLORS[i % COLORS.length],
        size: 7 + (i % 3) * 3,
      })),
    [triggerKey],
  );

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-50 overflow-hidden"
    >
      <AnimatePresence>
        {triggerKey > 0 &&
          pieces.map((p) => (
            <motion.span
              key={p.id}
              initial={{ opacity: 1, y: -20, x: 0, rotate: 0, scale: 1 }}
              animate={{
                opacity: [1, 1, 0],
                y: '72vh',
                x: p.dx,
                rotate: p.rotate,
                scale: 0.85,
              }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.75, delay: p.delay, ease: [0.22, 1, 0.36, 1] }}
              style={{
                position: 'fixed',
                top: '4%',
                left: `${p.left}%`,
                width: p.size,
                height: p.size * 0.65,
                borderRadius: 3,
                backgroundColor: p.color,
                border: '1px solid #141414',
              }}
            />
          ))}
      </AnimatePresence>
    </div>
  );
}
