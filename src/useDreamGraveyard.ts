/**
 * useDreamGraveyard.ts — single state source for the entire experience.
 *
 * Rules:
 * - confirmRelease for a saved entry (isPersistedEntry) → persist-first:
 *   saveDreams BEFORE removing from state; on failure retain entry + slot.
 * - confirmRelease for a never-persisted entry → remove from state directly;
 *   no saveDreams call needed.
 * - All other mutations call saveDreams after state change and set
 *   storageDegraded on failure (Scenario B).
 */

import { useCallback, useEffect, useReducer } from 'react';
import { loadDreams, saveDreams, isPersistedEntry } from './storage';
import { PHASE_AT, prefersReducedMotion } from './TIMING';
import type {
  Dream,
  DreamGraveyardApi,
  DreamId,
  DreamStatus,
  Phase,
  ReleaseState,
  StorageFlags,
} from './types';

// ─── State shape ──────────────────────────────────────────────────────────────

interface State {
  dreams: Dream[];
  phase: Phase;
  openEntryId: DreamId | null;
  releaseState: ReleaseState;
  storageFlags: StorageFlags;
  privacyNoticeShown: boolean;
}

// ─── Actions ──────────────────────────────────────────────────────────────────

type Action =
  | { type: 'LOAD'; dreams: Dream[]; startupCorrupted: boolean }
  | { type: 'SET_PHASE'; phase: Phase }
  | { type: 'RECORD'; dream: Dream; storageDegraded: boolean }
  | { type: 'OPEN_ENTRY'; id: DreamId }
  | { type: 'CLOSE_ENTRY' }
  | { type: 'SET_STATUS'; id: DreamId; status: DreamStatus; resolvedAt: number; storageDegraded: boolean }
  | { type: 'BEGIN_RELEASE' }
  | { type: 'RELEASE_SUCCESS'; id: DreamId }
  | { type: 'RELEASE_FAIL' }
  | { type: 'SET_STORAGE_DEGRADED' };

// ─── Reducer ──────────────────────────────────────────────────────────────────

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'LOAD':
      return {
        ...state,
        dreams: action.dreams,
        storageFlags: {
          ...state.storageFlags,
          startupCorrupted: action.startupCorrupted,
        },
      };

    case 'SET_PHASE':
      return { ...state, phase: action.phase };

    case 'RECORD': {
      const flags = action.storageDegraded
        ? { ...state.storageFlags, storageDegraded: true }
        : state.storageFlags;
      return {
        ...state,
        dreams: [...state.dreams, action.dream],
        storageFlags: flags,
        privacyNoticeShown: true,
      };
    }

    case 'OPEN_ENTRY':
      return { ...state, openEntryId: action.id, releaseState: 'idle' };

    case 'CLOSE_ENTRY':
      return { ...state, openEntryId: null, releaseState: 'idle' };

    case 'SET_STATUS': {
      const flags = action.storageDegraded
        ? { ...state.storageFlags, storageDegraded: true }
        : state.storageFlags;
      return {
        ...state,
        storageFlags: flags,
        dreams: state.dreams.map((d) =>
          d.id === action.id
            ? { ...d, status: action.status, resolvedAt: action.resolvedAt }
            : d,
        ),
      };
    }

    case 'BEGIN_RELEASE':
      return { ...state, releaseState: 'confirming' };

    case 'RELEASE_SUCCESS':
      return {
        ...state,
        dreams: state.dreams.filter((d) => d.id !== action.id),
        openEntryId: null,
        releaseState: 'idle',
      };

    case 'RELEASE_FAIL':
      return {
        ...state,
        releaseState: 'persist-failed',
        storageFlags: { ...state.storageFlags, storageDegraded: true },
      };

    case 'SET_STORAGE_DEGRADED':
      return {
        ...state,
        storageFlags: { ...state.storageFlags, storageDegraded: true },
      };

    default:
      return state;
  }
}

// ─── Initial state ────────────────────────────────────────────────────────────

function makeInitialState(): State {
  const { dreams, startupCorrupted } = loadDreams();
  return {
    dreams,
    phase: prefersReducedMotion() ? 'ready' : dreams.length > 0 ? 'ghost' : 'light',
    openEntryId: null,
    releaseState: 'idle',
    storageFlags: { startupCorrupted, storageDegraded: false },
    privacyNoticeShown: dreams.length > 0,
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function lowestFreeIndex(dreams: Dream[]): number {
  const used = new Set(dreams.map((d) => d.positionIndex));
  for (let i = 0; i <= 7; i++) {
    if (!used.has(i)) return i;
  }
  return -1; // should never happen when canRecord is checked first
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useDreamGraveyard(): DreamGraveyardApi {
  const [state, dispatch] = useReducer(reducer, undefined, makeInitialState);

  const canRecord = state.dreams.length < 8;

  // Opening choreography: advance phases on timers (overlapping with CSS animations).
  useEffect(() => {
    if (state.phase === 'ready') return;
    const returning = state.phase === 'ghost'; // return visit: compressed to ~1 s
    const scale = returning ? 1 / 3 : 1;
    const timers: ReturnType<typeof setTimeout>[] = [];
    if (state.phase === 'light') {
      timers.push(setTimeout(() => dispatch({ type: 'SET_PHASE', phase: 'ghost' }), PHASE_AT.ghost));
    }
    timers.push(setTimeout(() => dispatch({ type: 'SET_PHASE', phase: 'greeting' }), PHASE_AT.greeting * scale));
    timers.push(setTimeout(() => dispatch({ type: 'SET_PHASE', phase: 'ready' }), PHASE_AT.ready * scale));
    return () => timers.forEach(clearTimeout);
    // Run once on mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const recordDream = useCallback(
    (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || trimmed.length > 280) return null;
      if (state.dreams.length >= 8) return null;

      const positionIndex = lowestFreeIndex(state.dreams);
      const dream: Dream = {
        id: crypto.randomUUID(),
        text: trimmed,
        status: 'resting',
        positionIndex,
        createdAt: Date.now(),
        resolvedAt: null,
      };

      const ok = saveDreams([...state.dreams, dream]);
      dispatch({ type: 'RECORD', dream, storageDegraded: !ok });
      return dream.id;
    },
    [state.dreams],
  );

  const openEntry = useCallback((id: DreamId) => {
    dispatch({ type: 'OPEN_ENTRY', id });
  }, []);

  const closeEntry = useCallback(() => {
    dispatch({ type: 'CLOSE_ENTRY' });
  }, []);

  const chooseRemember = useCallback(
    (id: DreamId) => {
      const resolvedAt = Date.now();
      const next = state.dreams.map((d) =>
        d.id === id ? { ...d, status: 'remembered' as DreamStatus, resolvedAt } : d,
      );
      const ok = saveDreams(next);
      dispatch({ type: 'SET_STATUS', id, status: 'remembered', resolvedAt, storageDegraded: !ok });
    },
    [state.dreams],
  );

  const chooseRekindle = useCallback(
    (id: DreamId) => {
      const resolvedAt = Date.now();
      const next = state.dreams.map((d) =>
        d.id === id ? { ...d, status: 'rekindled' as DreamStatus, resolvedAt } : d,
      );
      const ok = saveDreams(next);
      dispatch({ type: 'SET_STATUS', id, status: 'rekindled', resolvedAt, storageDegraded: !ok });
    },
    [state.dreams],
  );

  const beginRelease = useCallback((_id: DreamId) => {
    dispatch({ type: 'BEGIN_RELEASE' });
  }, []);

  const confirmRelease = useCallback(
    (id: DreamId) => {
      if (!isPersistedEntry(id)) {
        // Never-persisted: drop from memory directly, no save needed
        dispatch({ type: 'RELEASE_SUCCESS', id });
        return true;
      }

      // Persist-first: attempt to save without this entry before changing state
      const without = state.dreams.filter((d) => d.id !== id);
      const ok = saveDreams(without);

      if (ok) {
        dispatch({ type: 'RELEASE_SUCCESS', id });
      } else {
        dispatch({ type: 'RELEASE_FAIL' });
      }
      return ok;
    },
    [state.dreams],
  );

  const retryRelease = useCallback(
    (id: DreamId) => {
      // Same as confirmRelease but only called when releaseState === 'persist-failed'
      const without = state.dreams.filter((d) => d.id !== id);
      const ok = saveDreams(without);

      if (ok) {
        dispatch({ type: 'RELEASE_SUCCESS', id });
      } else {
        dispatch({ type: 'RELEASE_FAIL' });
      }
      return ok;
    },
    [state.dreams],
  );

  return {
    dreams: state.dreams,
    canRecord,
    phase: state.phase,
    openEntryId: state.openEntryId,
    releaseState: state.releaseState,
    storageFlags: state.storageFlags,
    privacyNoticeShown: state.privacyNoticeShown,
    recordDream,
    openEntry,
    closeEntry,
    chooseRemember,
    chooseRekindle,
    beginRelease,
    confirmRelease,
    retryRelease,
  };
}
