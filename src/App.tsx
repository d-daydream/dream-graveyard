import { useState, useRef, useCallback, useEffect } from 'react';
import { useDreamGraveyard } from './useDreamGraveyard';
import { GraveyardScene } from './components/GraveyardScene';
import type { GhostChoice, GhostMood } from './components/GuideGhost';
import { EntryModal } from './components/EntryModal';
import { WatercolorDefs } from './components/art/WatercolorDefs';
import type { DreamId } from './types';

type FocusTarget = { kind: 'plot'; id: DreamId } | { kind: 'recorder' } | null;

export default function App() {
  const hook = useDreamGraveyard();
  const [ghostMessage, setGhostMessage] = useState<string | undefined>();
  const [ghostMood, setGhostMood] = useState<GhostMood | undefined>();
  const [ghostChoices, setGhostChoices] = useState<GhostChoice[] | undefined>();
  const [farewellActive, setFarewellActive] = useState(false);
  const [farewellPos, setFarewellPos] = useState<{ x: number; y: number } | null>(null);
  const focusAfterClose = useRef<FocusTarget>(null);
  const lastOpenedId = useRef<DreamId | null>(null);

  const moodTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /** Show a pose (and optionally a line) for a few seconds, then go back to idle. */
  const react = useCallback((mood: GhostMood, msg?: string, holdMs = 3000, choices?: GhostChoice[]) => {
    setGhostMood(mood);
    setGhostMessage(msg);
    setGhostChoices(choices);
    clearTimeout(moodTimer.current);
    moodTimer.current = setTimeout(() => {
      setGhostMood(undefined);
      setGhostMessage(undefined);
      setGhostChoices(undefined);
    }, holdMs);
  }, []);
  useEffect(() => () => clearTimeout(moodTimer.current), []);

  const handleRecord = useCallback(
    (text: string) => {
      const id = hook.recordDream(text);
      if (!id) return;
      // The ghost takes the note and asks how it should be kept. Leaving it unanswered is fine.
      react('letter', 'I will keep this safe. How should I hold it?', 16000, [
        { label: 'Let it rest', onPick: () => react('letter', 'Resting here, then.') },
        {
          label: 'Remember it',
          onPick: () => { hook.chooseRemember(id); react('flower', 'White flowers, for what was.'); },
        },
        {
          label: 'Rekindle it',
          onPick: () => { hook.chooseRekindle(id); react('lantern', 'A light, for what is still alive.'); },
        },
      ]);
    },
    [hook, react],
  );

  const openEntry = useCallback(
    (id: DreamId) => {
      lastOpenedId.current = id;
      focusAfterClose.current = { kind: 'plot', id };
      hook.openEntry(id);
      clearTimeout(moodTimer.current);
      setGhostMood(undefined);
      setGhostMessage(undefined);
      setGhostChoices(undefined);
    },
    [hook],
  );

  // Restore focus once the modal has closed.
  useEffect(() => {
    if (hook.openEntryId !== null) return;
    const target = focusAfterClose.current;
    if (!target) return;
    focusAfterClose.current = null;
    if (target.kind === 'recorder') {
      document.getElementById('dream-input')?.focus();
    } else {
      document.querySelector<HTMLElement>(`[data-dream-id="${target.id}"]`)?.focus();
    }
  }, [hook.openEntryId]);

  const handleRemember = useCallback(() => {
    if (!hook.openEntryId) return;
    hook.chooseRemember(hook.openEntryId);
    hook.closeEntry();
    react('shy', 'I will keep this close, for as long as you need.');
  }, [hook, react]);

  const handleRekindle = useCallback(() => {
    if (!hook.openEntryId) return;
    hook.chooseRekindle(hook.openEntryId);
    hook.closeEntry();
    react('flower', 'The light is yours again. Carry it onward.');
  }, [hook, react]);

  const handleBeginRelease = useCallback(() => {
    if (!hook.openEntryId) return;
    hook.beginRelease(hook.openEntryId);
  }, [hook]);

  /** Capture the stone's position relative to the scene before it unmounts. */
  const capturePos = useCallback((id: DreamId) => {
    const btn = document.querySelector<HTMLElement>(`[data-dream-id="${id}"]`);
    const sceneEl = document.querySelector<HTMLElement>('.graveyard-scene');
    if (!btn || !sceneEl) return null;
    const b = btn.getBoundingClientRect();
    const s = sceneEl.getBoundingClientRect();
    return { x: b.left - s.left + b.width / 2 - 24, y: b.top - s.top - 20 };
  }, []);

  const finishRelease = useCallback(
    (pos: { x: number; y: number } | null) => {
      focusAfterClose.current = { kind: 'recorder' };
      if (pos) {
        setFarewellPos(pos);
        setFarewellActive(true);
      }
      react('farewell', 'Safe travels, little one.');
    },
    [react],
  );

  const handleConfirmRelease = useCallback(() => {
    if (!hook.openEntryId) return;
    const pos = capturePos(hook.openEntryId);
    // Moth + focus move only after the release actually succeeded.
    if (hook.confirmRelease(hook.openEntryId)) finishRelease(pos);
  }, [hook, capturePos, finishRelease]);

  const handleRetryRelease = useCallback(() => {
    if (!hook.openEntryId) return;
    const pos = capturePos(hook.openEntryId);
    if (hook.retryRelease(hook.openEntryId)) finishRelease(pos);
  }, [hook, capturePos, finishRelease]);

  const handleFarewellDone = useCallback(() => {
    setFarewellActive(false);
    setFarewellPos(null);
  }, []);

  const openDream = hook.openEntryId
    ? hook.dreams.find((d) => d.id === hook.openEntryId)
    : null;

  return (
    <div className="app">
      <WatercolorDefs />
      {hook.storageFlags.startupCorrupted && (
        <div className="notice notice--warn" role="alert">
          The graveyard has forgotten everything — you can start again.
        </div>
      )}
      {hook.storageFlags.storageDegraded && (
        <div className="notice notice--warn" role="status">
          Changes to your graveyard may last only for this visit.
        </div>
      )}

      <div aria-hidden={openDream ? true : undefined} className="app__scene-wrap">
        <GraveyardScene
          dreams={hook.dreams}
          canRecord={hook.canRecord}
          phase={hook.phase}
          privacyNoticeShown={hook.privacyNoticeShown}
          ghostMessage={ghostMessage}
          ghostMood={ghostMood}
          ghostChoices={ghostChoices}
          onRecord={handleRecord}
          onOpenEntry={openEntry}
          farewellActive={farewellActive}
          farewellPos={farewellPos}
          onFarewellDone={handleFarewellDone}
        />
      </div>

      {openDream && (
        <EntryModal
          dream={openDream}
          releaseState={hook.releaseState}
          onClose={hook.closeEntry}
          onRemember={handleRemember}
          onRekindle={handleRekindle}
          onBeginRelease={handleBeginRelease}
          onConfirmRelease={handleConfirmRelease}
          onRetryRelease={handleRetryRelease}
        />
      )}
    </div>
  );
}
