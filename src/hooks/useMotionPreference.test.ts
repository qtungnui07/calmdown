import { describe, expect, it } from 'vitest';
import { motionIsReduced, readMotionMode } from './useMotionPreference';

describe('Cove motion preference', () => {
  it('rejects missing or malformed persisted values', () => {
    expect(readMotionMode(null)).toBe('system');
    expect(readMotionMode(undefined)).toBe('system');
    expect(readMotionMode('ALLOW')).toBe('system');
    expect(readMotionMode({})).toBe('system');
    expect(readMotionMode('allow')).toBe('allow');
    expect(readMotionMode('system')).toBe('system');
    expect(readMotionMode('reduce')).toBe('reduce');
  });

  it('uses the system preference only in the default system mode', () => {
    expect(motionIsReduced('system', true)).toBe(true);
    expect(motionIsReduced('system', false)).toBe(false);
  });

  it('allows an explicit Cove-only opt-in even when the system requests reduction', () => {
    expect(motionIsReduced('allow', true)).toBe(false);
    expect(motionIsReduced('allow', false)).toBe(false);
  });

  it('always honors an explicit request to reduce motion', () => {
    expect(motionIsReduced('reduce', true)).toBe(true);
    expect(motionIsReduced('reduce', false)).toBe(true);
  });
});
