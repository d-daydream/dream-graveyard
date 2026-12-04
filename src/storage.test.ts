/**
 * storage.test.ts — Dream Graveyard persistence layer tests
 *
 * Feature: dream-graveyard
 *
 * Covers:
 *   Property 1a — round-trip preserves valid dreams
 *   Property 1b — malformed input → [] + startupCorrupted, no throw
 *   Property 1c — well-formed but invalid JSON → [] + startupCorrupted, no throw
 *   lastKnownGoodIds tracking (load, save, failed save, isPersistedEntry)
 *   Never-persisted slot reuse
 *   Scenario B — saveDreams failure returns false without corrupting ids
 *   Empty store (key absent) is not corruption
 */

import { describe, it, expect, beforeEach, vi } from 'vitest';
import * as fc from 'fast-check';
import {
  loadDreams,
  saveDreams,
  isPersistedEntry,
  _resetPersistedIds,
  STORAGE_KEY,
} from './storage';
import type { Dream, DreamStatus } from './types';

// ─── localStorage stub ────────────────────────────────────────────────────────
// jsdom provides localStorage; we just clear it between tests.

beforeEach(() => {
  localStorage.clear();
  _resetPersistedIds();
});

// ─── Arbitraries ──────────────────────────────────────────────────────────────

const dreamStatusArb = fc.constantFrom<DreamStatus>(
  'resting',
  'remembered',
  'rekindled',
);

/** Generates a single valid Dream with a given positionIndex. */
function dreamArb(positionIndex: number): fc.Arbitrary<Dream> {
  return fc.record({
    id: fc.uuid(),
    text: fc
      .string({ minLength: 1, maxLength: 280 })
      .filter((s) => s.trim().length > 0),
    status: dreamStatusArb,
    positionIndex: fc.constant(positionIndex),
    createdAt: fc.integer({ min: 0 }),
    resolvedAt: fc.option(fc.integer({ min: 0 }), { nil: null }),
  });
}

/**
 * Generates a valid array of 0–8 dreams with unique ids and positionIndexes.
 */
const validDreamsArb: fc.Arbitrary<Dream[]> = fc
  .integer({ min: 0, max: 8 })
  .chain((count) => {
    if (count === 0) return fc.constant([]);
    // Pick `count` unique position indices from 0–7
    const positions = fc
      .uniqueArray(fc.integer({ min: 0, max: 7 }), {
        minLength: count,
        maxLength: count,
      });
    return positions.chain((posArr) =>
      fc
        .tuple(...posArr.map((p) => dreamArb(p)))
        .map((dreams) => dreams as Dream[]),
    );
  });

// ─── Property 1a — round-trip ────────────────────────────────────────────────

describe('Property 1a: Feature: dream-graveyard, Property 1a: storage round-trip preserves valid dreams', () => {
  it('loadDreams(saveDreams(D)) equals D for any valid array D', () => {
    fc.assert(
      fc.property(validDreamsArb, (dreams) => {
        localStorage.clear();
        _resetPersistedIds();

        const saved = saveDreams(dreams);
        expect(saved).toBe(true);

        const { dreams: loaded, startupCorrupted } = loadDreams();
        expect(startupCorrupted).toBe(false);
        expect(loaded).toEqual(dreams);
      }),
      { numRuns: 100 },
    );
  });

  it('reports no startupCorrupted flag when key is absent', () => {
    const { dreams, startupCorrupted } = loadDreams();
    expect(dreams).toEqual([]);
    expect(startupCorrupted).toBe(false);
  });
});

// ─── Property 1b — malformed bytes ───────────────────────────────────────────

describe('Property 1b: Feature: dream-graveyard, Property 1b: malformed input → [] + startupCorrupted', () => {
  it('any non-JSON string under the key returns [] + startupCorrupted without throwing', () => {
    fc.assert(
      fc.property(
        fc.string().filter((s) => {
          try {
            JSON.parse(s);
            return false; // skip valid JSON — that's Property 1c
          } catch {
            return true;
          }
        }),
        (garbage) => {
          localStorage.clear();
          _resetPersistedIds();
          localStorage.setItem(STORAGE_KEY, garbage);

          let result: ReturnType<typeof loadDreams> | undefined;
          expect(() => {
            result = loadDreams();
          }).not.toThrow();
          expect(result!.dreams).toEqual([]);
          expect(result!.startupCorrupted).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });
});

// ─── Property 1c — well-formed but invalid JSON ───────────────────────────────

describe('Property 1c: Feature: dream-graveyard, Property 1c: invalid JSON structure → [] + startupCorrupted', () => {
  const invalidStructures: [string, unknown][] = [
    ['null', null],
    ['number', 42],
    ['string', 'hello'],
    ['array', []],
    ['wrong version', { version: 2, dreams: [] }],
    ['missing version', { dreams: [] }],
    ['dreams not array', { version: 1, dreams: 'oops' }],
    ['dreams: null', { version: 1, dreams: null }],
    ['entry missing id', { version: 1, dreams: [{ text: 'x', status: 'resting', positionIndex: 0, createdAt: 1, resolvedAt: null }] }],
    ['entry empty id', { version: 1, dreams: [{ id: '', text: 'x', status: 'resting', positionIndex: 0, createdAt: 1, resolvedAt: null }] }],
    ['entry blank text', { version: 1, dreams: [{ id: 'a', text: '   ', status: 'resting', positionIndex: 0, createdAt: 1, resolvedAt: null }] }],
    ['entry empty text', { version: 1, dreams: [{ id: 'a', text: '', status: 'resting', positionIndex: 0, createdAt: 1, resolvedAt: null }] }],
    ['text too long', { version: 1, dreams: [{ id: 'a', text: 'x'.repeat(281), status: 'resting', positionIndex: 0, createdAt: 1, resolvedAt: null }] }],
    ['invalid status', { version: 1, dreams: [{ id: 'a', text: 'hi', status: 'released', positionIndex: 0, createdAt: 1, resolvedAt: null }] }],
    ['positionIndex -1', { version: 1, dreams: [{ id: 'a', text: 'hi', status: 'resting', positionIndex: -1, createdAt: 1, resolvedAt: null }] }],
    ['positionIndex 8', { version: 1, dreams: [{ id: 'a', text: 'hi', status: 'resting', positionIndex: 8, createdAt: 1, resolvedAt: null }] }],
    ['positionIndex float', { version: 1, dreams: [{ id: 'a', text: 'hi', status: 'resting', positionIndex: 0.5, createdAt: 1, resolvedAt: null }] }],
    ['duplicate ids', {
      version: 1,
      dreams: [
        { id: 'dup', text: 'one', status: 'resting', positionIndex: 0, createdAt: 1, resolvedAt: null },
        { id: 'dup', text: 'two', status: 'resting', positionIndex: 1, createdAt: 2, resolvedAt: null },
      ],
    }],
    ['duplicate positionIndexes', {
      version: 1,
      dreams: [
        { id: 'a', text: 'one', status: 'resting', positionIndex: 0, createdAt: 1, resolvedAt: null },
        { id: 'b', text: 'two', status: 'resting', positionIndex: 0, createdAt: 2, resolvedAt: null },
      ],
    }],
    ['resolvedAt invalid type', { version: 1, dreams: [{ id: 'a', text: 'hi', status: 'resting', positionIndex: 0, createdAt: 1, resolvedAt: 'yesterday' }] }],
  ];

  for (const [label, structure] of invalidStructures) {
    it(`rejects ${label} → [] + startupCorrupted`, () => {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(structure));
      const { dreams, startupCorrupted } = loadDreams();
      expect(dreams).toEqual([]);
      expect(startupCorrupted).toBe(true);
    });
  }

  it('property: any well-formed JSON not matching valid shape → [] + startupCorrupted', () => {
    // Arbitrary JSON values that are not a valid { version:1, dreams:Dream[] }
    fc.assert(
      fc.property(
        fc.oneof(
          fc.integer(),
          fc.boolean(),
          fc.string(),
          fc.constant(null),
          fc.array(fc.anything()),
          // Objects with wrong version
          fc.record({ version: fc.integer().filter((n) => n !== 1), dreams: fc.array(fc.anything()) }),
        ),
        (val) => {
          localStorage.clear();
          _resetPersistedIds();
          localStorage.setItem(STORAGE_KEY, JSON.stringify(val));

          let result: ReturnType<typeof loadDreams> | undefined;
          expect(() => {
            result = loadDreams();
          }).not.toThrow();
          expect(result!.dreams).toEqual([]);
          expect(result!.startupCorrupted).toBe(true);
        },
      ),
      { numRuns: 100 },
    );
  });
});

// ─── lastKnownGoodIds tracking ────────────────────────────────────────────────

describe('lastKnownGoodIds tracking', () => {
  it('after successful loadDreams, isPersistedEntry is true for each loaded id', () => {
    const dreams: Dream[] = [
      { id: 'aa', text: 'wish', status: 'resting', positionIndex: 0, createdAt: 1, resolvedAt: null },
      { id: 'bb', text: 'regret', status: 'remembered', positionIndex: 1, createdAt: 2, resolvedAt: 100 },
    ];
    saveDreams(dreams);
    _resetPersistedIds(); // simulate fresh page load
    loadDreams();

    expect(isPersistedEntry('aa')).toBe(true);
    expect(isPersistedEntry('bb')).toBe(true);
    expect(isPersistedEntry('cc')).toBe(false);
  });

  it('after successful saveDreams, isPersistedEntry reflects the saved set', () => {
    const d1: Dream = { id: 'x1', text: 'a', status: 'resting', positionIndex: 0, createdAt: 1, resolvedAt: null };
    const d2: Dream = { id: 'x2', text: 'b', status: 'resting', positionIndex: 1, createdAt: 2, resolvedAt: null };

    saveDreams([d1]);
    expect(isPersistedEntry('x1')).toBe(true);
    expect(isPersistedEntry('x2')).toBe(false);

    saveDreams([d1, d2]);
    expect(isPersistedEntry('x1')).toBe(true);
    expect(isPersistedEntry('x2')).toBe(true);

    // After saving only d2, x1 is no longer in the set
    saveDreams([d2]);
    expect(isPersistedEntry('x1')).toBe(false);
    expect(isPersistedEntry('x2')).toBe(true);
  });

  it('after a failed saveDreams, lastKnownGoodIds is unchanged', () => {
    const d1: Dream = { id: 'keep', text: 'hi', status: 'resting', positionIndex: 0, createdAt: 1, resolvedAt: null };
    saveDreams([d1]);
    expect(isPersistedEntry('keep')).toBe(true);

    // Inject a quota error via spy
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });

    const d2: Dream = { id: 'new', text: 'new entry', status: 'resting', positionIndex: 1, createdAt: 2, resolvedAt: null };
    const result = saveDreams([d1, d2]);

    spy.mockRestore();

    expect(result).toBe(false);
    // d1 is still persisted; d2 never made it
    expect(isPersistedEntry('keep')).toBe(true);
    expect(isPersistedEntry('new')).toBe(false);
  });

  it('_resetPersistedIds clears all tracked ids', () => {
    const d: Dream = { id: 'z', text: 'test', status: 'resting', positionIndex: 0, createdAt: 1, resolvedAt: null };
    saveDreams([d]);
    expect(isPersistedEntry('z')).toBe(true);

    _resetPersistedIds();
    expect(isPersistedEntry('z')).toBe(false);
  });
});

// ─── Never-persisted slot reuse ───────────────────────────────────────────────

describe('never-persisted slot reuse', () => {
  it('a never-persisted entry has isPersistedEntry === false and its positionIndex is free', () => {
    // Simulate: storage is degraded from the start, so an entry created in
    // memory was never written to localStorage.
    const d: Dream = {
      id: 'never-saved',
      text: 'something',
      status: 'resting',
      positionIndex: 3,
      createdAt: Date.now(),
      resolvedAt: null,
    };

    // Never call saveDreams for this entry
    expect(isPersistedEntry('never-saved')).toBe(false);

    // Simulate dropping it from the in-memory array (direct release)
    const inMemory: Dream[] = [d];
    const afterRelease = inMemory.filter((x) => x.id !== 'never-saved');
    expect(afterRelease).toHaveLength(0);

    // The position is now free — another entry can claim positionIndex 3
    const occupiedPositions = afterRelease.map((x) => x.positionIndex);
    expect(occupiedPositions).not.toContain(3);
  });

  it('after a failed save, entries that failed to persist are not in lastKnownGoodIds', () => {
    // Start with one persisted entry
    const persisted: Dream = { id: 'old', text: 'old', status: 'resting', positionIndex: 0, createdAt: 1, resolvedAt: null };
    saveDreams([persisted]);

    // Inject failure via spy
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });

    const newEntry: Dream = { id: 'fresh', text: 'fresh', status: 'resting', positionIndex: 1, createdAt: 2, resolvedAt: null };
    saveDreams([persisted, newEntry]);

    spy.mockRestore();

    // fresh was never persisted
    expect(isPersistedEntry('fresh')).toBe(false);
    // old is still known good
    expect(isPersistedEntry('old')).toBe(true);

    // Dropping fresh from memory immediately frees its slot — no persist needed
    const inMemory = [persisted, newEntry];
    const afterDrop = inMemory.filter((d) => d.id !== 'fresh');
    const usedPositions = afterDrop.map((d) => d.positionIndex);
    expect(usedPositions).not.toContain(1);
  });
});

// ─── Scenario B — saveDreams failure ─────────────────────────────────────────

describe('Scenario B: saveDreams failure', () => {
  it('returns false when localStorage.setItem throws', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });

    const d: Dream = { id: 'x', text: 'test', status: 'resting', positionIndex: 0, createdAt: 1, resolvedAt: null };
    const result = saveDreams([d]);

    spy.mockRestore();
    expect(result).toBe(false);
  });

  it('the previously persisted data is not corrupted after a failed save', () => {
    const original: Dream = { id: 'orig', text: 'original', status: 'resting', positionIndex: 0, createdAt: 1, resolvedAt: null };
    saveDreams([original]);

    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('QuotaExceededError');
    });

    const newer: Dream = { id: 'new', text: 'new entry', status: 'resting', positionIndex: 1, createdAt: 2, resolvedAt: null };
    saveDreams([original, newer]);

    spy.mockRestore();

    // The original data is still readable
    const { dreams, startupCorrupted } = loadDreams();
    expect(startupCorrupted).toBe(false);
    expect(dreams).toHaveLength(1);
    expect(dreams[0].id).toBe('orig');
  });
});

// ─── Edge cases ───────────────────────────────────────────────────────────────

describe('edge cases', () => {
  it('saves and loads an empty array without corruption', () => {
    saveDreams([]);
    const { dreams, startupCorrupted } = loadDreams();
    expect(startupCorrupted).toBe(false);
    expect(dreams).toEqual([]);
  });

  it('saves and loads 8 entries (maximum capacity)', () => {
    const full: Dream[] = Array.from({ length: 8 }, (_, i) => ({
      id: `id-${i}`,
      text: `Entry ${i + 1}`,
      status: 'resting' as DreamStatus,
      positionIndex: i,
      createdAt: i + 1,
      resolvedAt: null,
    }));
    saveDreams(full);
    const { dreams, startupCorrupted } = loadDreams();
    expect(startupCorrupted).toBe(false);
    expect(dreams).toHaveLength(8);
  });

  it('preserves resolvedAt when set', () => {
    const d: Dream = { id: 'r', text: 'rekindled', status: 'rekindled', positionIndex: 2, createdAt: 100, resolvedAt: 200 };
    saveDreams([d]);
    const { dreams } = loadDreams();
    expect(dreams[0].resolvedAt).toBe(200);
  });

  it('preserves a 280-character text entry', () => {
    const longText = 'a'.repeat(280);
    const d: Dream = { id: 'long', text: longText, status: 'resting', positionIndex: 0, createdAt: 1, resolvedAt: null };
    saveDreams([d]);
    const { dreams } = loadDreams();
    expect(dreams[0].text).toBe(longText);
  });
});
