/**
 * useDreamGraveyard.test.ts
 *
 * Feature: dream-graveyard
 *
 * Property 2a — saved entry: confirmRelease calls saveDreams before state mutation
 * Property 2b — never-persisted entry: confirmRelease removes from state without saveDreams
 * Property 3  — occupancy gate (canRecord ↔ |dreams| < 8)
 * Property 4  — status idempotence (Remember/Rekindle sequences, no duplicates)
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as fc from 'fast-check';
import { renderHook, act } from '@testing-library/react';
import { useDreamGraveyard } from './useDreamGraveyard';
import * as storage from './storage';
import { _resetPersistedIds } from './storage';
import type { Dream, DreamStatus } from './types';

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeDream(overrides: Partial<Dream> = {}): Dream {
  return {
    id: crypto.randomUUID(),
    text: 'A wish.',
    status: 'resting',
    positionIndex: 0,
    createdAt: Date.now(),
    resolvedAt: null,
    ...overrides,
  };
}

/** Renders the hook with localStorage pre-seeded with the given dreams. */
function renderWithDreams(dreams: Dream[]) {
  localStorage.clear();
  _resetPersistedIds();
  if (dreams.length > 0) storage.saveDreams(dreams);
  return renderHook(() => useDreamGraveyard());
}

beforeEach(() => {
  localStorage.clear();
  _resetPersistedIds();
  vi.restoreAllMocks();
});

// ─── Property 2a — persist-first Release for saved entries ───────────────────

describe('Property 2a: Feature: dream-graveyard, Property 2a: confirmRelease persist-first for saved entries', () => {
  it('calls saveDreams before removing from state on success', () => {
    const dream = makeDream({ id: 'saved-1', positionIndex: 0 });
    const { result } = renderWithDreams([dream]);

    expect(result.current.dreams).toHaveLength(1);
    expect(storage.isPersistedEntry('saved-1')).toBe(true);

    const saveSpy = vi.spyOn(storage, 'saveDreams');
    let saveCalledBeforeStateChange = false;

    // Intercept saveDreams; at the moment it's called, state still has the dream
    saveSpy.mockImplementation((dreams) => {
      // State hasn't changed yet — still 1 dream in the hook (we check via dreams arg)
      saveCalledBeforeStateChange = !dreams.some((d) => d.id === 'saved-1');
      return true; // success
    });

    act(() => {
      result.current.beginRelease('saved-1');
      result.current.confirmRelease('saved-1');
    });

    expect(saveSpy).toHaveBeenCalledTimes(1);
    expect(saveCalledBeforeStateChange).toBe(true); // saved without 'saved-1'
    expect(result.current.dreams).toHaveLength(0);
    expect(result.current.releaseState).toBe('idle');
    expect(result.current.openEntryId).toBeNull();
  });

  it('retains entry and sets releaseState to persist-failed when saveDreams fails', () => {
    const dream = makeDream({ id: 'saved-2', positionIndex: 0 });
    const { result } = renderWithDreams([dream]);

    vi.spyOn(storage, 'saveDreams').mockReturnValue(false);

    act(() => {
      result.current.beginRelease('saved-2');
      result.current.confirmRelease('saved-2');
    });

    // Entry is retained, slot is occupied
    expect(result.current.dreams).toHaveLength(1);
    expect(result.current.dreams[0].id).toBe('saved-2');
    expect(result.current.releaseState).toBe('persist-failed');
    expect(result.current.storageFlags.storageDegraded).toBe(true);
  });

  it('retryRelease succeeds when saveDreams recovers', () => {
    const dream = makeDream({ id: 'retry-1', positionIndex: 0 });
    const { result } = renderWithDreams([dream]);

    // First attempt fails
    const saveSpy = vi.spyOn(storage, 'saveDreams').mockReturnValueOnce(false);

    act(() => {
      result.current.beginRelease('retry-1');
      result.current.confirmRelease('retry-1');
    });
    expect(result.current.releaseState).toBe('persist-failed');

    // Second attempt succeeds
    saveSpy.mockReturnValueOnce(true);

    act(() => {
      result.current.retryRelease('retry-1');
    });
    expect(result.current.dreams).toHaveLength(0);
    expect(result.current.releaseState).toBe('idle');
  });

  it('property: for any saved dream, confirmRelease never releases without a successful saveDreams', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 7 }),
        (pos) => {
          localStorage.clear();
          _resetPersistedIds();
          vi.restoreAllMocks();

          const dream = makeDream({ id: `prop-${pos}`, positionIndex: pos });
          storage.saveDreams([dream]);

          const { result } = renderHook(() => useDreamGraveyard());

          // Inject failure
          vi.spyOn(storage, 'saveDreams').mockReturnValue(false);

          act(() => {
            result.current.beginRelease(dream.id);
            result.current.confirmRelease(dream.id);
          });

          // Dream must still be there
          expect(result.current.dreams.some((d) => d.id === dream.id)).toBe(true);
          expect(result.current.releaseState).toBe('persist-failed');

          vi.restoreAllMocks();
        },
      ),
      { numRuns: 20 },
    );
  });
});

// ─── Property 2b — never-persisted entry: direct memory release ──────────────

describe('Property 2b: Feature: dream-graveyard, Property 2b: confirmRelease removes never-persisted entry without saveDreams', () => {
  it('removes a never-persisted entry directly without calling saveDreams', () => {
    // Start fresh — no pre-seeded dreams, storage degraded from the start
    localStorage.clear();
    _resetPersistedIds();

    // Inject a save failure so the entry is never persisted when recorded
    const saveSpy = vi.spyOn(storage, 'saveDreams').mockReturnValue(false);

    const { result } = renderHook(() => useDreamGraveyard());

    act(() => { result.current.recordDream('A regret.'); });
    expect(result.current.dreams).toHaveLength(1);
    const id = result.current.dreams[0].id;
    expect(storage.isPersistedEntry(id)).toBe(false);

    // Now restore saveDreams so we can detect if it's called during release
    saveSpy.mockRestore();
    const saveSpy2 = vi.spyOn(storage, 'saveDreams');

    act(() => {
      result.current.openEntry(id);
      result.current.beginRelease(id);
      result.current.confirmRelease(id);
    });

    // saveDreams must NOT have been called for a never-persisted entry
    expect(saveSpy2).not.toHaveBeenCalled();
    expect(result.current.dreams).toHaveLength(0);
    expect(result.current.releaseState).toBe('idle');
  });

  it('freed slot is available for a new entry after never-persisted release', () => {
    localStorage.clear();
    _resetPersistedIds();

    // Record without persistence
    vi.spyOn(storage, 'saveDreams').mockReturnValue(false);
    const { result } = renderHook(() => useDreamGraveyard());

    act(() => { result.current.recordDream('Something.'); });
    const freedPos = result.current.dreams[0].positionIndex;
    const id = result.current.dreams[0].id;

    vi.restoreAllMocks();

    act(() => {
      result.current.openEntry(id);
      result.current.beginRelease(id);
      result.current.confirmRelease(id);
    });
    expect(result.current.dreams).toHaveLength(0);

    // New entry may reuse the freed position
    act(() => { result.current.recordDream('Another wish.'); });
    expect(result.current.dreams).toHaveLength(1);
    expect(result.current.dreams[0].positionIndex).toBe(freedPos);
  });
});

// ─── Property 3 — occupancy gate ─────────────────────────────────────────────

describe('Property 3: Feature: dream-graveyard, Property 3: occupancy gate', () => {
  it('canRecord is true when fewer than 8 entries exist', () => {
    const { result } = renderWithDreams([]);
    expect(result.current.canRecord).toBe(true);
  });

  it('canRecord is false when 8 entries exist', () => {
    const full: Dream[] = Array.from({ length: 8 }, (_, i) =>
      makeDream({ id: `full-${i}`, positionIndex: i }),
    );
    const { result } = renderWithDreams(full);
    expect(result.current.canRecord).toBe(false);
  });

  it('recordDream on a full store is a no-op', () => {
    const full: Dream[] = Array.from({ length: 8 }, (_, i) =>
      makeDream({ id: `noop-${i}`, positionIndex: i }),
    );
    const { result } = renderWithDreams(full);

    act(() => { result.current.recordDream('Should be ignored.'); });
    expect(result.current.dreams).toHaveLength(8);
  });

  it('property: canRecord ↔ |dreams| < 8 at all sizes 0–8', () => {
    for (let n = 0; n <= 8; n++) {
      const dreams = Array.from({ length: n }, (_, i) =>
        makeDream({ id: `p3-${n}-${i}`, positionIndex: i }),
      );
      const { result } = renderWithDreams(dreams);
      expect(result.current.canRecord).toBe(n < 8);
    }
  });
});

// ─── Property 4 — status idempotence ─────────────────────────────────────────

describe('Property 4: Feature: dream-graveyard, Property 4: status idempotence', () => {
  it('choosing Remember sets status to remembered', () => {
    const dream = makeDream({ id: 'st-1', positionIndex: 0 });
    const { result } = renderWithDreams([dream]);

    act(() => { result.current.chooseRemember('st-1'); });
    expect(result.current.dreams[0].status).toBe('remembered');
  });

  it('choosing Rekindle sets status to rekindled', () => {
    const dream = makeDream({ id: 'st-2', positionIndex: 0 });
    const { result } = renderWithDreams([dream]);

    act(() => { result.current.chooseRekindle('st-2'); });
    expect(result.current.dreams[0].status).toBe('rekindled');
  });

  it('repeated Remember calls do not duplicate decoration — status stays remembered', () => {
    const dream = makeDream({ id: 'idem-1', positionIndex: 0 });
    const { result } = renderWithDreams([dream]);

    act(() => { result.current.chooseRemember('idem-1'); });
    act(() => { result.current.chooseRemember('idem-1'); });
    act(() => { result.current.chooseRemember('idem-1'); });

    const matches = result.current.dreams.filter((d) => d.id === 'idem-1');
    expect(matches).toHaveLength(1);
    expect(matches[0].status).toBe('remembered');
  });

  it('switching Remember → Rekindle → Remember produces exactly one decoration', () => {
    const dream = makeDream({ id: 'switch-1', positionIndex: 0 });
    const { result } = renderWithDreams([dream]);

    act(() => { result.current.chooseRemember('switch-1'); });
    act(() => { result.current.chooseRekindle('switch-1'); });
    act(() => { result.current.chooseRemember('switch-1'); });

    const matches = result.current.dreams.filter((d) => d.id === 'switch-1');
    expect(matches).toHaveLength(1);
    expect(matches[0].status).toBe('remembered');
  });

  it('property: any sequence of Remember/Rekindle choices, final status equals last choice', () => {
    const statuses: DreamStatus[] = ['remembered', 'rekindled'];
    fc.assert(
      fc.property(
        fc.array(fc.constantFrom<DreamStatus>(...statuses), { minLength: 1, maxLength: 10 }),
        (sequence) => {
          const dream = makeDream({ id: 'seq-1', positionIndex: 0 });
          const { result } = renderWithDreams([dream]);

          for (const status of sequence) {
            act(() => {
              if (status === 'remembered') result.current.chooseRemember('seq-1');
              else result.current.chooseRekindle('seq-1');
            });
          }

          const last = sequence[sequence.length - 1];
          const found = result.current.dreams.find((d) => d.id === 'seq-1');
          expect(found?.status).toBe(last);
          // No duplicate entries
          expect(result.current.dreams.filter((d) => d.id === 'seq-1')).toHaveLength(1);
        },
      ),
      { numRuns: 50 },
    );
  });
});

// ─── Misc: basic lifecycle ────────────────────────────────────────────────────

describe('basic lifecycle', () => {
  it('recordDream adds an entry with resting status', () => {
    const { result } = renderWithDreams([]);
    act(() => { result.current.recordDream('Learn piano.'); });

    expect(result.current.dreams).toHaveLength(1);
    expect(result.current.dreams[0].text).toBe('Learn piano.');
    expect(result.current.dreams[0].status).toBe('resting');
  });

  it('whitespace-only text is ignored', () => {
    const { result } = renderWithDreams([]);
    act(() => { result.current.recordDream('   '); });
    expect(result.current.dreams).toHaveLength(0);
  });

  it('openEntry sets openEntryId', () => {
    const dream = makeDream({ id: 'open-1', positionIndex: 0 });
    const { result } = renderWithDreams([dream]);

    act(() => { result.current.openEntry('open-1'); });
    expect(result.current.openEntryId).toBe('open-1');
  });

  it('closeEntry clears openEntryId and resets releaseState', () => {
    const dream = makeDream({ id: 'close-1', positionIndex: 0 });
    const { result } = renderWithDreams([dream]);

    act(() => { result.current.openEntry('close-1'); });
    act(() => { result.current.beginRelease('close-1'); });
    act(() => { result.current.closeEntry(); });

    expect(result.current.openEntryId).toBeNull();
    expect(result.current.releaseState).toBe('idle');
  });

  it('privacyNoticeShown is false before first entry and true after', () => {
    const { result } = renderWithDreams([]);
    expect(result.current.privacyNoticeShown).toBe(false);

    act(() => { result.current.recordDream('A wish.'); });
    expect(result.current.privacyNoticeShown).toBe(true);
  });

  it('assigns unique positionIndexes to successive entries', () => {
    const { result } = renderWithDreams([]);
    act(() => { result.current.recordDream('Entry one.'); });
    act(() => { result.current.recordDream('Entry two.'); });
    act(() => { result.current.recordDream('Entry three.'); });

    const positions = result.current.dreams.map((d) => d.positionIndex);
    expect(new Set(positions).size).toBe(3);
  });
});
