import { FrameSprite } from '../art/FrameSprite';

/**
 * Which painted pose the Guide Ghost shows.
 * Art: `ghost/` is the lantern pose (frames loop); every other mood is a still
 * named `ghost-<mood>` in src/assets/art/.
 */
export type GhostMood = 'lantern' | 'wave' | 'letter' | 'flower' | 'sleep' | 'farewell' | 'sad' | 'ponder' | 'shy';

const ART: Record<GhostMood, string> = {
  lantern: 'ghost',
  wave: 'ghost-wave',
  letter: 'ghost-letter',
  flower: 'ghost-flower',
  sleep: 'ghost-sleep',
  farewell: 'ghost-farewell',
  sad: 'ghost-sad',
  ponder: 'ghost-ponder',
  shy: 'ghost-shy',
};

export interface GhostChoice {
  label: string;
  onPick: () => void;
}

interface GuideGhostProps {
  message?: string;
  mood?: GhostMood;
  /** Quick replies shown under the message, like a chat. */
  choices?: GhostChoice[];
}

export function GuideGhost({ message, mood = 'lantern', choices }: GuideGhostProps) {
  return (
    <div className="guide-ghost" data-mood={mood}>
      <div className="guide-ghost__body" aria-hidden="true">
        {mood === 'lantern' && <span className="guide-ghost__glow" />}
        <FrameSprite
          key={mood}
          name={ART[mood]}
          fps={10}
          mode="loop"
          className="guide-ghost__img"
        />
      </div>
      {message && (
        <p className="guide-ghost__message" aria-live="polite">
          {message}
        </p>
      )}
      {choices && choices.length > 0 && (
        <div className="guide-ghost__choices" role="group" aria-label="Choose how to keep this">
          {choices.map((c) => (
            <button key={c.label} type="button" className="guide-ghost__choice" onClick={c.onPick}>
              {c.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
