import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { vi } from 'vitest';
import { TIMING } from './TIMING';
import { useDreamGraveyard } from './useDreamGraveyard';
import { _resetPersistedIds, saveDreams } from './storage';

describe('welcome timeline', () => {
  it('recorder is usable within 4 seconds', () => {
    expect(TIMING.timeToInput).toBeLessThanOrEqual(4000);
  });

  it('first visit advances light -> ghost -> greeting -> ready', () => {
    vi.useFakeTimers();
    localStorage.clear();
    _resetPersistedIds();
    const { result } = renderHook(() => useDreamGraveyard());
    expect(result.current.phase).toBe('light');
    act(() => { vi.advanceTimersByTime(TIMING.ghostFloatInStart + 1); });
    expect(result.current.phase).toBe('ghost');
    act(() => { vi.advanceTimersByTime(TIMING.greeting1Start); });
    expect(result.current.phase).toBe('greeting');
    act(() => { vi.advanceTimersByTime(TIMING.timeToInput); });
    expect(result.current.phase).toBe('ready');
    vi.useRealTimers();
  });

  it('return visit is ready within 1 second', () => {
    vi.useFakeTimers();
    localStorage.clear();
    _resetPersistedIds();
    saveDreams([{ id: 'a', text: 'x', status: 'resting', positionIndex: 0, createdAt: 1, resolvedAt: null }]);
    const { result } = renderHook(() => useDreamGraveyard());
    expect(result.current.phase).toBe('ghost');
    act(() => { vi.advanceTimersByTime(1000); });
    expect(result.current.phase).toBe('ready');
    vi.useRealTimers();
  });

  it('reduced motion starts in ready', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduce'), media: q, addEventListener() {}, removeEventListener() {} }));
    localStorage.clear();
    _resetPersistedIds();
    const { result } = renderHook(() => useDreamGraveyard());
    expect(result.current.phase).toBe('ready');
    vi.unstubAllGlobals();
  });
});
