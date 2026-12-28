import { useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { EXPO_EASE } from './motion/MotionPrimitives';

export function AuthModal() {
  const { authModalOpen, setAuthModalOpen, signIn, signUp, user, profile, syncStatus, signOut } =
    useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('Ananya');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  useEffect(() => {
    if (!authModalOpen) return;
    setError(null);
    setInfo(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAuthModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [authModalOpen, setAuthModalOpen]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const res = await signIn(email.trim(), password);
        if (res.error) setError(res.error);
        else setAuthModalOpen(false);
      } else {
        const res = await signUp(email.trim(), password, displayName);
        if (res.error) setError(res.error);
        else if (res.needsConfirmation) {
          setInfo('Check your inbox to confirm your email, then sign in here.');
          setMode('signin');
        } else {
          setAuthModalOpen(false);
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {authModalOpen && (
        <motion.div
          key="auth-modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[160] flex items-center justify-center bg-black/45 p-4"
          onClick={() => setAuthModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="Account sign in"
        >
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.28, ease: EXPO_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[400px] rounded-[24px] bg-[#FFFDF8] border-[1.5px] border-[#E7BDD3] p-6 shadow-[0_18px_46px_rgba(20,20,20,0.2)] space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#8A2B63]">
                  Ananya’s Room · Cloud sync
                </span>
                <h2 className="font-serif-editorial m-0 mt-1 text-[32px] font-bold leading-none text-[#22141B]">
                  {user ? 'Your account' : mode === 'signin' ? 'Welcome back' : 'Create account'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                aria-label="Close"
                className="w-8 h-8 rounded-full bg-[#FBF5E6] hover:bg-[#F5B8DA] border-0 text-[16px] text-[#141414] cursor-pointer"
              >
                ×
              </button>
            </div>

            {user ? (
              <div className="space-y-4">
                <div className="rounded-[16px] bg-[#FCEEF6] border border-[#E5B0CC] p-4 space-y-1 text-[14px]">
                  <div className="font-semibold text-[#22141B]">
                    {profile?.display_name ?? user.email}
                  </div>
                  <div className="text-[12.5px] text-[#6B4458]">{user.email}</div>
                  <div className="pt-1 flex items-center gap-2 text-[12px] font-medium">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{
                        backgroundColor:
                          syncStatus === 'connected'
                            ? '#7C9A51'
                            : syncStatus === 'syncing'
                              ? '#E0A83F'
                              : '#B88996',
                      }}
                    />
                    <span>
                      {syncStatus === 'connected'
                        ? 'Connected to Supabase PostgreSQL'
                        : syncStatus === 'syncing'
                          ? 'Connecting to backend...'
                          : 'Backend offline (run uvicorn on port 8000)'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await signOut();
                    setAuthModalOpen(false);
                  }}
                  className="w-full rounded-full bg-[#141414] hover:bg-[#8A2B63] text-white border-0 py-2.5 text-[13px] font-semibold uppercase tracking-[0.1em] cursor-pointer transition-colors"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-3.5">
                {mode === 'signup' && (
                  <label className="block space-y-1">
                    <span className="text-[12px] font-semibold text-[#4E3542]">Display name</span>
                    <input
                      type="text"
                      required
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      className="w-full rounded-[12px] border border-[#E3C8D6] bg-white px-3.5 py-2 text-[14px] focus:outline-none focus:border-[#8A2B63]"
                    />
                  </label>
                )}

                <label className="block space-y-1">
                  <span className="text-[12px] font-semibold text-[#4E3542]">Email</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-[12px] border border-[#E3C8D6] bg-white px-3.5 py-2 text-[14px] focus:outline-none focus:border-[#8A2B63]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[12px] font-semibold text-[#4E3542]">Password</span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full rounded-[12px] border border-[#E3C8D6] bg-white px-3.5 py-2 text-[14px] focus:outline-none focus:border-[#8A2B63]"
                  />
                </label>

                {error && (
                  <p className="m-0 rounded-[10px] bg-[#FCE8EE] px-3 py-2 text-[12.5px] text-[#7D2242]">
                    {error}
                  </p>
                )}
                {info && (
                  <p className="m-0 rounded-[10px] bg-[#EDF6E2] px-3 py-2 text-[12.5px] text-[#35521A]">
                    {info}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-[#141414] hover:bg-[#8A2B63] disabled:opacity-60 text-white border-0 py-2.5 text-[13px] font-semibold uppercase tracking-[0.1em] cursor-pointer transition-colors"
                >
                  {submitting
                    ? 'Please wait...'
                    : mode === 'signin'
                      ? 'Sign in'
                      : 'Create account'}
                </button>

                <div className="text-center text-[12.5px] text-[#6B4458]">
                  {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode(mode === 'signin' ? 'signup' : 'signin');
                      setError(null);
                    }}
                    className="bg-transparent border-0 p-0 font-semibold underline text-[#8A2B63] cursor-pointer"
                  >
                    {mode === 'signin' ? 'Sign up' : 'Sign in'}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
