import { AnimatePresence, motion } from 'framer-motion';

export interface ToastItem {
  id: number;
  title: string;
  subtitle?: string;
  color: string;
}

interface ToastStackProps {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-[300px] pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.button
            key={toast.id}
            type="button"
            onClick={() => onDismiss(toast.id)}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto text-left rounded-[16px] px-4 py-3 border-2 border-[#141414] flex items-center gap-3"
            style={{
              backgroundColor: toast.color,
              boxShadow: 'var(--shadow-toast)',
            }}
            aria-label={`Dismiss notification: ${toast.title}`}
          >
            <svg
              width={20}
              height={20}
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <path
                d="M12 2.5l2.3 6.2L20.5 11l-6.2 2.3L12 19.5l-2.3-6.2L3.5 11l6.2-2.3L12 2.5z"
                fill="#fff"
                stroke="#141414"
                strokeWidth={1.8}
                strokeLinejoin="round"
              />
            </svg>
            <span className="min-w-0">
              <span className="block font-semibold text-[14px] leading-[1.25] text-[#141414]">
                {toast.title}
              </span>
              {toast.subtitle && (
                <span className="block text-[12px] text-[#141414]/80 mt-[2px]">
                  {toast.subtitle}
                </span>
              )}
            </span>
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}
