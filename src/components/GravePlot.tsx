import type { Dream } from '../types';
import type { SlotPosition } from '../positions';
import { FrameSprite } from '../art/FrameSprite';
import { hasArt, variantFor } from '../art/manifest';

interface GravePlotProps {
  dream: Dream;
  position: SlotPosition;
  mobilePosition: SlotPosition;
  onClick: () => void;
}

/**
 * One recorded entry. Every layer is painted art on the same 4:3 canvas, stacked:
 *   stone-N          the marker (N picked from the entry id)
 *   remember[-idle]  flowers, for remembered entries
 *   rekindle[-idle]  lantern light, for rekindled entries
 * Until stone art is supplied, each entry is a small paper wish-note left in the grass,
 * glowing softly. The glow colour shows its state: lavender (resting), pearl (remembered),
 * amber (rekindled).
 */
export function GravePlot({ dream, position, mobilePosition, onClick }: GravePlotProps) {
  const label = `Open entry: ${dream.text.slice(0, 40)}${dream.text.length > 40 ? '…' : ''}`;
  const tag = dream.text.length > 46 ? `${dream.text.slice(0, 44).trimEnd()}…` : dream.text;
  const stone = variantFor('stone', dream.id);
  const noted = !stone;
  const preview = dream.text.length > 42 ? `${dream.text.slice(0, 40).trimEnd()}…` : dream.text;

  return (
    <button
      data-dream-id={dream.id}
      className={`grave-plot grave-plot--${dream.status}${noted ? ' grave-plot--note' : ''}`}
      style={{
        '--x': `${position.x}%`,
        '--y': `${position.y}%`,
        '--ds': position.scale,
        '--drot': `${position.rot}deg`,
        '--mx': `${mobilePosition.x}%`,
        '--my': `${mobilePosition.y}%`,
        '--mobile-stone-scale': mobilePosition.scale,
        '--mobile-rot': `${mobilePosition.rot}deg`,
      } as React.CSSProperties}
      onClick={onClick}
      aria-label={label}
      type="button"
    >
      <span className="grave-plot__art" aria-hidden="true">
        {noted && <span className={`grave-plot__halo grave-plot__halo--${dream.status}`} />}
        {stone ? (
          <FrameSprite name={stone} fps={8} mode="loop" className="grave-plot__layer" />
        ) : (
          <span className={`grave-plot__note grave-plot__note--${dream.status}`}>
            <span className="grave-plot__note-text">{preview}</span>
            {dream.status !== 'resting' && hasArt(dream.status === 'remembered' ? 'mark-flower' : 'mark-lantern') && (
              <FrameSprite
                name={dream.status === 'remembered' ? 'mark-flower' : 'mark-lantern'}
                mode="static"
                className="grave-plot__mark"
              />
            )}
          </span>
        )}
        {dream.status === 'remembered' && !noted && (
          <FrameSprite
            key={`remember-${dream.id}`}
            name="remember"
            then="remember-idle"
            mode="once"
            fps={12}
            className="grave-plot__layer"
            fallback={<span className="grave-plot__glow grave-plot__glow--remember" />}
          />
        )}
        {dream.status === 'rekindled' && !noted && (
          <FrameSprite
            key={`rekindle-${dream.id}`}
            name="rekindle"
            then="rekindle-idle"
            mode="once"
            fps={12}
            className="grave-plot__layer"
            fallback={<span className="grave-plot__glow grave-plot__glow--rekindle" />}
          />
        )}
      </span>
      <span className="grave-plot__tag" aria-hidden="true">{tag}</span>
    </button>
  );
}
