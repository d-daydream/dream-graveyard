// ─── Core domain types ───────────────────────────────────────────────────────

export type DreamStatus = 'resting' | 'remembered' | 'rekindled';
// Released entries are deleted entirely; they never appear in storage.

export type DreamId = string; // crypto.randomUUID()

export interface Dream {
  id: DreamId;
  text: string;           // 1–280 chars, non-whitespace
  status: DreamStatus;
  positionIndex: number;  // 0–7, unique among stored dreams
  createdAt: number;      // epoch ms
  resolvedAt: number | null; // set when Remember or Rekindle is chosen
}

// ─── Release state machine ────────────────────────────────────────────────────

export type ReleaseState = 'idle' | 'confirming' | 'persist-failed';

// ─── Opening phase ────────────────────────────────────────────────────────────

export type Phase = 'light' | 'ghost' | 'greeting' | 'ready';

// ─── Storage result flags ─────────────────────────────────────────────────────

export interface StorageFlags {
  startupCorrupted: boolean;
  storageDegraded: boolean;
}

// ─── Hook API surface ─────────────────────────────────────────────────────────

export interface DreamGraveyardApi {
  dreams: Dream[];
  canRecord: boolean;          // dreams.length < 8
  phase: Phase;
  openEntryId: DreamId | null; // which entry the modal shows
  releaseState: ReleaseState;
  storageFlags: StorageFlags;
  privacyNoticeShown: boolean; // true once first dream is saved

  /** Returns the new entry's id, or null when nothing was recorded (empty, too long, or full). */
  recordDream(text: string): DreamId | null;
  openEntry(id: DreamId): void;
  closeEntry(): void;
  chooseRemember(id: DreamId): void;
  chooseRekindle(id: DreamId): void;
  beginRelease(id: DreamId): void;
  /** Re-attempts the persisted deletion. Only meaningful for saved entries. */
  retryRelease(id: DreamId): boolean;
  /**
   * For saved entries (isPersistedEntry === true): persist-first — saveDreams
   * before state change; on failure retains entry and sets releaseState.
   * For never-persisted entries: removes from memory directly, no saveDreams.
   */
  confirmRelease(id: DreamId): boolean;
}
