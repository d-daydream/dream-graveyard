import { useCallback, useRef, useState } from 'react';
import { SceneBackground } from './SceneBackground';
import { AmbientLayers } from './AmbientLayers';
import { GuideGhost, type GhostChoice, type GhostMood } from './GuideGhost';
import { GravePlot } from './GravePlot';
import { DreamRecorder } from './DreamRecorder';
import { FarewellMoth } from './FarewellMoth';
import { Sparkle } from './Sparkle';
import { AboutButton } from './AboutButton';
import { POSITIONS, MOBILE_POSITIONS } from '../positions';
import type { Dream, DreamId, Phase } from '../types';

interface GraveyardSceneProps {
  phase: Phase;
  dreams: Dream[];
  canRecord: boolean;
  privacyNoticeShown: boolean;
  ghostMessage?: string;
  ghostMood?: GhostMood;
  ghostChoices?: GhostChoice[];
  onRecord: (text: string) => void;
  onOpenEntry: (id: DreamId) => void;
  farewellActive: boolean;
  farewellPos: { x: number; y: number } | null;
  onFarewellDone: () => void;
}

export function GraveyardScene({
  phase,
  dreams,
  canRecord,
  privacyNoticeShown,
  ghostMessage,
  ghostMood,
  ghostChoices,
  onRecord,
  onOpenEntry,
  farewellActive,
  farewellPos,
  onFarewellDone,
}: GraveyardSceneProps) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const frame = useRef(0);
  const [typing, setTyping] = useState(false);

  // Gentle depth: the scenery drifts a few pixels against the pointer, nearer layers a little more.
  const onPointerMove = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch') return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const el = sceneRef.current;
      if (!el) return;
      el.style.setProperty('--px', ((clientX / window.innerWidth) * 2 - 1).toFixed(3));
      el.style.setProperty('--py', ((clientY / window.innerHeight) * 2 - 1).toFixed(3));
    });
  }, []);

  // A moment's mood wins; otherwise sleep when every place is taken. The cover and idle ghost is the lantern one.
  const mood: GhostMood = ghostMood ?? (!canRecord ? 'sleep' : typing ? 'ponder' : 'lantern');

  return (
    <div
      ref={sceneRef}
      className={`graveyard-scene phase-${phase}`}
      data-phase={phase}
      onPointerMove={onPointerMove}
    >
      <div className="scene-layers">
        <SceneBackground />
        <AmbientLayers />
      </div>

      <AboutButton />

      {/* Left column: greeting + inline recorder, laid out together so they stay aligned */}
      <div className="scene-left">
        <div className="scene-greeting">
          <h1 className="scene-greeting__heading">
            Welcome, dreamer.
            <Sparkle className="sparkle sparkle--a" />
            <Sparkle className="sparkle sparkle--b" />
          </h1>
          <p className="scene-greeting__sub">What have you left unfinished?</p>
        </div>

        <DreamRecorder
          onSubmit={onRecord}
          privacyNoticeShown={privacyNoticeShown}
          canRecord={canRecord}
          onTypingChange={setTyping}
        />
      </div>

      {/* Guide Ghost — right side, near gate */}
      <GuideGhost message={ghostMessage} mood={mood} choices={ghostChoices} />

      {/* Grave plots — only for recorded entries */}
      {dreams.map((dream) => {
        const pos = POSITIONS[dream.positionIndex];
        if (!pos) return null;
        return (
          <GravePlot
            key={dream.id}
            dream={dream}
            position={pos}
            mobilePosition={MOBILE_POSITIONS[dream.positionIndex]}
            onClick={() => onOpenEntry(dream.id)}
          />
        );
      })}

      {/* Scene-level farewell moth */}
      {farewellActive && farewellPos && (
        <FarewellMoth
          key={`${farewellPos.x},${farewellPos.y}`}
          x={farewellPos.x}
          y={farewellPos.y}
          onDone={onFarewellDone}
        />
      )}
    </div>
  );
}
