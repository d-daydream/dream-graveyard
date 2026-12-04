import { useEffect, useRef, useState } from 'react';
import { Sparkle } from './Sparkle';

/**
 * The brand mark, doubling as a quiet "what is this?" affordance. Click (or
 * focus + Enter) opens a short popover explaining the project; it closes on a
 * second click, Escape, or clicking elsewhere.
 */
export function AboutButton() {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    function onClickAway(e: MouseEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    // Catches both mouse clicks and keyboard-activated buttons elsewhere on the page
    // (a button activated by Enter/Space never fires mousedown).
    function onFocusIn(e: FocusEvent) {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClickAway);
    document.addEventListener('focusin', onFocusIn);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClickAway);
      document.removeEventListener('focusin', onFocusIn);
    };
  }, [open]);

  return (
    <div className="scene-brand-wrap" ref={wrapRef}>
      <button
        type="button"
        className="scene-brand"
        aria-expanded={open}
        aria-controls="about-popover"
        onClick={() => setOpen((o) => !o)}
      >
        <Sparkle className="scene-brand__spark" />
        Dream Graveyard
      </button>
      {open && (
        <div id="about-popover" className="about-popover" role="note">
          <span className="about-popover__corner" aria-hidden="true" />
          <p className="about-popover__kicker">What is this graveyard?</p>
          <p className="about-popover__body">
            Leave a wish, a regret, or something you're ready to set down. Afterward, you decide
            what it means to you — keep it, carry it forward, or let it go. There's no wrong choice.
          </p>
          <p className="about-popover__note">Nothing you write ever leaves this browser.</p>
          <button type="button" className="about-popover__close" onClick={() => setOpen(false)}>
            Close
          </button>
        </div>
      )}
    </div>
  );
}
