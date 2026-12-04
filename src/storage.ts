/**
 * storage.ts — Dream Graveyard persistence layer
 *
 * All localStorage access goes through this module. The React layer never
 * touches localStorage directly.
 *
 * Key design points:
 * - `lastKnownGoodIds` tracks which entry ids have been confirmed written to
 *   localStorage (updated on every successful loadDreams or saveDreams call).
 * - `isPersistedEntry(id)` lets the hook distinguish saved entries (must use
 *   persist-first Release) from never-persisted entries (safe to drop from
 *   memory directly).
 */

import type { Dream, DreamId, DreamStatus } from './types';

// ─── Constants ────────────────────────────────────────────────────────────────

export const STORAGE_KEY = 'dream-graveyard:v1';
const STORAGE_VERSION = 1;
const MAX_TEXT_LENGTH = 280;
const MAX_POSITION_INDEX = 7;
const VALID_STATUSES: DreamStatus[] = ['resting', 'remembered', 'rekindled'];

// ─── Module-level persisted-id tracking ──────────────────────────────────────

let lastKnownGoodIds: Set<DreamId> = new Set();

/**
 * Returns true if `id` was present in the last successful load or save.
 * An entry created in memory after a failed save is NOT in this set.
 */
export function isPersistedEntry(id: DreamId): boolean {
  return lastKnownGoodIds.has(id);
}

/** Exposed for tests that need to reset module state between cases. */
export function _resetPersistedIds(): void {
  lastKnownGoodIds = new Set();
}

// ─── Validation helpers ───────────────────────────────────────────────────────

function isValidStatus(value: unknown): value is DreamStatus {
  return VALID_STATUSES.includes(value as DreamStatus);
}

function isNonBlankString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidDream(value: unknown): value is Dream {
  if (typeof value !== 'object' || value === null) return false;
  const d = value as Record<string, unknown>;

  if (typeof d.id !== 'string' || d.id.length === 0) return false;
  if (!isNonBlankString(d.text)) return false;
  if (d.text.length > MAX_TEXT_LENGTH) return false;
  if (!isValidStatus(d.status)) return false;
  if (
    typeof d.positionIndex !== 'number' ||
    !Number.isInteger(d.positionIndex) ||
    d.positionIndex < 0 ||
    d.positionIndex > MAX_POSITION_INDEX
  )
    return false;
  if (typeof d.createdAt !== 'number') return false;
  if (d.resolvedAt !== null && typeof d.resolvedAt !== 'number') return false;

  return true;
}

function validateDreams(dreams: unknown[]): dreams is Dream[] {
  if (!Array.isArray(dreams)) return false;

  // Check each entry individually
  for (const item of dreams) {
    if (!isValidDream(item)) return false;
  }

  // No duplicate ids
  const ids = dreams.map((d) => (d as Dream).id);
  if (new Set(ids).size !== ids.length) return false;

  // No duplicate positionIndexes
  const positions = dreams.map((d) => (d as Dream).positionIndex);
  if (new Set(positions).size !== positions.length) return false;

  return true;
}

// ─── Public API ───────────────────────────────────────────────────────────────

export interface LoadResult {
  dreams: Dream[];
  startupCorrupted: boolean;
}

/**
 * Reads and validates dream-graveyard:v1 from localStorage.
 * On success, updates `lastKnownGoodIds` to the loaded ids.
 * On any parse or validation error, returns [] with startupCorrupted: true.
 * Never throws.
 */
export function loadDreams(): LoadResult {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      // No data yet — fresh session, not an error
      lastKnownGoodIds = new Set();
      return { dreams: [], startupCorrupted: false };
    }

    const parsed: unknown = JSON.parse(raw);

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      (parsed as Record<string, unknown>).version !== STORAGE_VERSION
    ) {
      return { dreams: [], startupCorrupted: true };
    }

    const { dreams } = parsed as { dreams: unknown };

    if (!Array.isArray(dreams)) {
      return { dreams: [], startupCorrupted: true };
    }

    if (!validateDreams(dreams)) {
      return { dreams: [], startupCorrupted: true };
    }

    lastKnownGoodIds = new Set(dreams.map((d) => d.id));
    return { dreams, startupCorrupted: false };
  } catch {
    return { dreams: [], startupCorrupted: true };
  }
}

/**
 * Serializes `dreams` and writes to localStorage.
 * On success, updates `lastKnownGoodIds` and returns true.
 * On any error (quota, private mode), leaves `lastKnownGoodIds` unchanged
 * and returns false.
 * Never throws.
 */
export function saveDreams(dreams: Dream[]): boolean {
  try {
    const payload = JSON.stringify({ version: STORAGE_VERSION, dreams });
    localStorage.setItem(STORAGE_KEY, payload);
    lastKnownGoodIds = new Set(dreams.map((d) => d.id));
    return true;
  } catch {
    return false;
  }
}
