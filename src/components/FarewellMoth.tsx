import { useEffect, useRef } from 'react';
import { FrameSprite } from '../art/FrameSprite';

interface FarewellMothProps {
  x: number; // px from scene left (center of the released stone)
  y: number; // px from scene top
  onDone: () => void;
}

const FLIGHT_MS = 3600;

/**
 * Scene-level farewell. The painted moth (art: src/assets/art/moth/, a wing-flap
 * loop) rises from the captured stone position along a slow, wandering path and
 * fades into the sky. Independent of the already-removed stone.
 */
export function FarewellMoth({ x, y, onDone }: FarewellMothProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const timer = setTimeout(onDone, FLIGHT_MS + 600); // fail-safe
    function handleEnd(e: AnimationEvent) {
      if (e.target === el) { clearTimeout(timer); onDone(); }
    }
    el.addEventListener('animationend', handleEnd);
    return () => {
      clearTimeout(timer);
      el.removeEventListener('animationend', handleEnd);
    };
  }, [onDone]);

  return (
    <div
      ref={ref}
      className="farewell"
      aria-hidden="true"
      style={{ left: x, top: y, ['--flight' as string]: `${FLIGHT_MS}ms` }}
    >
      <FrameSprite
        name="moth"
        fps={14}
        mode="loop"
        className="farewell__moth"
        fallback={<span className="farewell__orb" />}
      />
    </div>
  );
}
