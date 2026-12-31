import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useMediaQuery } from './useMediaQuery';

export type MotionMode = 'system' | 'allow' | 'reduce';
export const MOTION_STORAGE_KEY = 'cove-motion-preference-v1';

export function readMotionMode(value: unknown): MotionMode {
  return value === 'allow' || value === 'reduce' || value === 'system' ? value : 'system';
}

export function motionIsReduced(mode: MotionMode, systemReduced: boolean): boolean {
  return mode === 'reduce' || (mode === 'system' && systemReduced);
}

interface MotionContextValue {
  mode: MotionMode;
  setMode: (mode: MotionMode) => void;
}

const MotionContext = createContext<MotionContextValue>({ mode: 'system', setMode: () => undefined });

export function MotionPreferenceProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<MotionMode>(() => {
    try { return readMotionMode(window.localStorage.getItem(MOTION_STORAGE_KEY)); }
    catch { return 'system'; }
  });
  const setMode = useCallback((next: MotionMode) => {
    setModeState(next);
    // This preference is scoped to Cove; never change operating-system settings.
    try { window.localStorage.setItem(MOTION_STORAGE_KEY, next); }
    catch { /* Restricted storage still gets a usable preference for this session. */ }
  }, []);
  const value = useMemo(() => ({ mode, setMode }), [mode, setMode]);

  useLayoutEffect(() => {
    document.documentElement.dataset.coveMotion = mode;
  }, [mode]);

  return <MotionContext.Provider value={value}>{children}</MotionContext.Provider>;
}

export function useMotionPreference(): MotionContextValue {
  return useContext(MotionContext);
}

export function useReducedMotion(): boolean {
  const { mode } = useContext(MotionContext);
  const systemReduced = useMediaQuery('(prefers-reduced-motion: reduce)');
  return motionIsReduced(mode, systemReduced);
}
