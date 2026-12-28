import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useMochi } from '../../context/MochiContext';

interface PlaybookItem {
  id: string;
  title: string;
  subtitle: string;
  done: boolean;
}

interface PlaybookState {
  applyNetwork: PlaybookItem[];
  interviewOffer: PlaybookItem[];
}

const STORAGE_KEY = 'ananyas-room-internship-playbook-v1';

const DEFAULT_PLAYBOOK: PlaybookState = {
  applyNetwork: [
    {
      id: 'an-1',
      title: 'Build a list of 30 target companies',
      subtitle: 'Startups, mid-size & dream companies',
      done: false,
    },
    {
      id: 'an-2',
      title: 'Send 10+ personalized cold DMs / referral asks',
      subtitle: 'Use the copy templates below',
      done: false,
    },
    {
      id: 'an-3',
      title: 'Apply daily (target 3–5 quality apps/day)',
      subtitle: 'Consistency beats panic bursts',
      done: false,
    },
  ],
  interviewOffer: [
    {
      id: 'io-1',
      title: 'Practice speaking your thought process out loud',
      subtitle: 'Clarify → Brute force → Optimize → Code → Test',
      done: false,
    },
    {
      id: 'io-2',
      title: 'Prepare 6 behavioral STAR stories',
      subtitle: 'Conflict, bug, leadership, fast learning, win',
      done: false,
    },
    {
      id: 'io-3',
      title: 'Send thank-you follow-up after every interview',
      subtitle: 'Within 24 hours',
      done: false,
    },
  ],
};

const OUTREACH_TEMPLATES = [
  {
    label: 'Referral ask',
    text: 'Hi [Name], I noticed you work on [Team] at [Company]! I recently applied for the [Role] internship (link/ID: [ID]) and have built [Project] using [Skills]. If you feel comfortable, I’d be grateful for a referral — happy to share my resume. Thank you!',
  },
  {
    label: 'Cold DM',
    text: 'Hi [Name], I really admire [Company]’s work on [Detail]. I’m a CS student focusing on [Skills] and built [Project]. Would love to connect and learn if your team is opening internship spots for [Season]!',
  },
  {
    label: 'Thank-you email',
    text: 'Hi [Interviewer], thank you so much for your time today and the thoughtful chat about [Topic/Team]. I really enjoyed discussing [Detail] and remain super excited about the [Role] internship. Wishing you a great rest of the week!',
  },
] as const;

function loadPlaybook(): PlaybookState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PLAYBOOK;
    const parsed = JSON.parse(raw) as Partial<PlaybookState>;
    return {
      applyNetwork:
        Array.isArray(parsed.applyNetwork) && parsed.applyNetwork.length > 0
          ? parsed.applyNetwork
          : DEFAULT_PLAYBOOK.applyNetwork,
      interviewOffer:
        Array.isArray(parsed.interviewOffer) && parsed.interviewOffer.length > 0
          ? parsed.interviewOffer
          : DEFAULT_PLAYBOOK.interviewOffer,
    };
  } catch {
    return DEFAULT_PLAYBOOK;
  }
}

export function ApplyAndInterviewCards() {
  const { pushToast, triggerMode } = useMochi();
  const [state, setState] = useState<PlaybookState>(() => loadPlaybook());
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage errors
    }
  }, [state]);

  const toggleItem = (group: keyof PlaybookState, id: string) => {
    const target = state[group].find((item) => item.id === id);
    if (!target) return;
    const nextDone = !target.done;
    setState((prev) => ({
      ...prev,
      [group]: prev[group].map((item) =>
        item.id === id ? { ...item, done: nextDone } : item,
      ),
    }));
    if (nextDone) {
      triggerMode('happy', 1800);
      pushToast('Checked off!', target.title, '#F5B8DA');
    }
  };

  const copyTemplate = async (label: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedLabel(label);
      pushToast('Copied template!', label, '#B6CBEA');
      window.setTimeout(() => setCopiedLabel((cur) => (cur === label ? null : cur)), 1800);
    } catch {
      pushToast('Select and copy manually', label, '#F5D867');
    }
  };

  const renderCard = (
    group: keyof PlaybookState,
    title: string,
    items: PlaybookItem[],
    footer?: React.ReactNode,
  ) => {
    const done = items.filter((i) => i.done).length;
    const allDone = done === items.length && items.length > 0;

    return (
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
        className="room-card rounded-[26px] bg-white border-[1.5px] border-[#ECE0E6] p-5 sm:p-6 space-y-3.5 font-soft"
        style={{ boxShadow: '0 8px 26px rgba(138, 43, 99, 0.05)' }}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="m-0 text-[22px] sm:text-[24px] font-bold tracking-[-0.015em] text-[#141414] leading-tight">
            {title}
          </h2>
          <span
            className="rounded-full px-3 py-1 text-[12.5px] font-bold tabular-nums shrink-0"
            style={{
              backgroundColor: allDone ? '#EBF5E6' : '#F6EFF3',
              color: allDone ? '#385C1E' : '#5B4651',
            }}
          >
            {done}/{items.length}
          </span>
        </div>

        <div className="space-y-2.5">
          {items.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-3.5 rounded-[18px] px-4 py-3.5 cursor-pointer transition-colors"
              style={{
                backgroundColor: item.done ? '#F2F7EC' : '#F7F1F4',
              }}
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={item.done}
                aria-label={item.title}
                onClick={() => toggleItem(group, item.id)}
                className="w-[24px] h-[24px] rounded-[7px] border-[1.8px] shrink-0 flex items-center justify-center cursor-pointer transition-colors bg-transparent p-0"
                style={{
                  backgroundColor: item.done ? '#7C9A51' : 'transparent',
                  borderColor: item.done ? '#5C7A31' : '#5E4954',
                }}
              >
                {item.done && (
                  <svg width={13} height={13} viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </button>

              <div className="min-w-0 flex-1" onClick={() => toggleItem(group, item.id)}>
                <div
                  className="text-[15.5px] font-bold leading-snug"
                  style={{
                    color: item.done ? '#456125' : '#141414',
                    textDecoration: item.done ? 'line-through' : 'none',
                    textDecorationColor: '#8CA768',
                  }}
                >
                  {item.title}
                </div>
                <div className="text-[13px] font-medium text-[#66565F] mt-0.5 leading-snug">
                  {item.subtitle}
                </div>
              </div>
            </div>
          ))}
        </div>

        {footer}
      </motion.section>
    );
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
      {renderCard(
        'applyNetwork',
        '4. Apply & Network',
        state.applyNetwork,
        <div className="pt-1 space-y-2.5">
          <button
            type="button"
            onClick={() => setTemplatesOpen((v) => !v)}
            aria-expanded={templatesOpen}
            className="rounded-full bg-[#FCF2F7] hover:bg-[#F7E0EC] border border-[#EBCAD9] px-3.5 py-1.5 text-[12px] font-bold text-[#7A2150] cursor-pointer transition-colors"
          >
            {templatesOpen ? 'Hide copy templates' : 'Show copy templates'}
          </button>

          <AnimatePresence initial={false}>
            {templatesOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="space-y-2 pt-0.5">
                  {OUTREACH_TEMPLATES.map((tpl) => (
                    <div
                      key={tpl.label}
                      className="rounded-[14px] bg-[#FCF8FA] border border-[#EBDCE4] p-3 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-bold text-[#5C2241]">{tpl.label}</span>
                        <button
                          type="button"
                          onClick={() => copyTemplate(tpl.label, tpl.text)}
                          className="rounded-full bg-white hover:bg-[#141414] hover:text-white border border-[#DEC8D4] px-2.5 py-0.5 text-[11px] font-bold text-[#5C3A4C] cursor-pointer transition-colors"
                        >
                          {copiedLabel === tpl.label ? 'Copied!' : 'Copy'}
                        </button>
                      </div>
                      <p className="m-0 text-[12.5px] text-[#4E3E47] leading-relaxed">{tpl.text}</p>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>,
      )}

      {renderCard('interviewOffer', '5. Interview & Offer', state.interviewOffer)}
    </div>
  );
}
