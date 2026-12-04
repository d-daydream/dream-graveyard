import { useEffect, useRef, useState } from 'react';
import type { Dream, ReleaseState } from '../types';
import { FrameSprite } from '../art/FrameSprite';
import { hasArt } from '../art/manifest';

interface EntryModalProps {
  dream: Dream;
  releaseState: ReleaseState;
  onClose: () => void;
  onRemember: () => void;
  onRekindle: () => void;
  onBeginRelease: () => void;
  onConfirmRelease: () => void;
  onRetryRelease: () => void;
}

const SPIRIT_LINES: Record<string, string> = {
  default: 'I kept a little light on for you.',
  remembered: 'You came back. That means something.',
  rekindled: 'Still burning, after all this time.',
};

export function EntryModal({
  dream,
  releaseState,
  onClose,
  onRemember,
  onRekindle,
  onBeginRelease,
  onConfirmRelease,
  onRetryRelease,
}: EntryModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Focus close button on open
  useEffect(() => {
    closeRef.current?.focus();
  }, []);

  // Escape key closes
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // Basic focus trap
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;

    function getFocusable() {
      return Array.from(
        panel!.querySelectorAll<HTMLElement>(
          'button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => !el.hasAttribute('disabled'));
    }

    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== 'Tab') return;
      const focusable = getFocusable();
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }

    panel.addEventListener('keydown', onKeyDown);
    return () => panel.removeEventListener('keydown', onKeyDown);
  }, []);

  const spiritLine = SPIRIT_LINES[dream.status] ?? SPIRIT_LINES.default;
  const leftOn = new Date(dream.createdAt).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="modal-scrim" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Your entry"
        ref={panelRef}
      >
        <button
          className="modal-panel__close"
          ref={closeRef}
          onClick={onClose}
          type="button"
          aria-label="Close"
        >
          <span aria-hidden="true">×</span>
        </button>

        <header className="modal-panel__head">
          <p className="modal-panel__kicker">Left here on {leftOn}</p>
          {dream.status !== 'resting' && (
            <span className={`modal-panel__badge modal-panel__badge--${dream.status}`}>
              {dream.status === 'remembered' ? 'Remembered' : 'Rekindled'}
            </span>
          )}
        </header>

        <blockquote className="modal-panel__text">{dream.text}</blockquote>

        <div className="modal-panel__ghost">
          <FrameSprite name="ghost" mode="static" className="modal-panel__ghost-img" />
          <div>
            <p className="modal-panel__ghost-line">I can sit with you for a while.</p>
            <p className="modal-panel__spirit">{spiritLine}</p>
          </div>
        </div>

        {releaseState === 'idle' && (
          <div className="modal-actions">
            <ActionCard
              kind="remember"
              label="Remember"
              desc="Keep it close. White flowers bloom beside it, so it's never forgotten."
              onClick={onRemember}
            />
            <ActionCard
              kind="rekindle"
              label="Rekindle"
              desc="Carry it forward. A lantern lights here, still burning."
              onClick={onRekindle}
            />
            <ActionCard
              kind="release"
              label="Release"
              desc="Set it down. A moth lifts it from the stone and carries it away."
              onClick={onBeginRelease}
            />
          </div>
        )}

        {releaseState === 'confirming' && (
          <div className="modal-confirm">
            <div className="modal-confirm__moth" aria-hidden="true">
              <FrameSprite name="moth" fps={10} mode="loop" />
            </div>
            <p className="modal-confirm__question">
              Let these words go? This will remove them from this graveyard.
            </p>
            <div className="modal-confirm__btns">
              <button className="modal-confirm__back" onClick={onClose} type="button">
                Go back
              </button>
              <button className="modal-confirm__go" onClick={onConfirmRelease} type="button">
                Let them go
              </button>
            </div>
          </div>
        )}

        {releaseState === 'persist-failed' && (
          <div className="modal-confirm modal-confirm--error">
            <div className="modal-confirm__moth" aria-hidden="true">
              <FrameSprite name="moth" mode="static" />
            </div>
            <p className="modal-confirm__question">
              The words could not be removed from this browser yet. You can try again.
            </p>
            <div className="modal-confirm__btns">
              <button className="modal-confirm__back" onClick={onClose} type="button">
                Go back
              </button>
              <button className="modal-confirm__go" onClick={onRetryRelease} type="button">
                Retry
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** Fallback art when icon-<kind>/ has no frames: the Guide Ghost's own pose for that ending. */
const MARK: Partial<Record<'remember' | 'rekindle' | 'release', string>> = {
  remember: 'ghost-flower',
  rekindle: 'ghost',
  release: 'ghost-sad',
};

/** One of the three endings. Icon art: src/assets/art/icon-<kind>/ (plays while hovered or focused). */
function ActionCard({
  kind,
  label,
  desc,
  onClick,
}: {
  kind: 'remember' | 'rekindle' | 'release';
  label: string;
  desc: string;
  onClick: () => void;
}) {
  const [on, setOn] = useState(false);
  const icon = `icon-${kind}`;
  return (
    <button
      className={`action action--${kind}`}
      onClick={onClick}
      type="button"
      onMouseEnter={() => setOn(true)}
      onMouseLeave={() => setOn(false)}
      onFocus={() => setOn(true)}
      onBlur={() => setOn(false)}
    >
      {hasArt(icon) ? (
        <span className="action__icon">
          <FrameSprite name={icon} fps={12} mode="loop" active={on} />
        </span>
      ) : (
        MARK[kind] &&
        hasArt(MARK[kind]) && (
          <span className="action__icon action__icon--ghost">
            <FrameSprite name={MARK[kind]} mode="static" />
          </span>
        )
      )}
      <span className="action__label">{label}</span>
      <span className="action__desc">{desc}</span>
    </button>
  );
}
