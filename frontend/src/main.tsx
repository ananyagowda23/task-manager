import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// One-time clean Day-1 reset so old test/sample progress starts at zero today.
// Leaves Supabase auth session keys untouched and runs only once per browser.
const FRESH_START_FLAG = 'ananyas-room-day1-reset-2026-12-28';
try {
  if (!window.localStorage.getItem(FRESH_START_FLAG)) {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith('ananyas-room-') && k !== FRESH_START_FLAG) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
    window.localStorage.setItem(FRESH_START_FLAG, new Date().toISOString());
  }
} catch {
  // Ignore storage restrictions
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
