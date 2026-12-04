import { useState, useRef, useEffect } from 'react';
import { FrameSprite } from '../art/FrameSprite';

const MAX_LENGTH = 280;
const COUNTER_THRESHOLD = 240;
const PLACEHOLDER = "A wish, a regret, or something you're ready to let go of\u2026";

interface DreamRecorderProps {
  onSubmit: (text: string) => void;
  privacyNoticeShown: boolean;
  canRecord: boolean;
  /** Fires when the box goes from empty to non-empty and back. */
  onTypingChange?: (typing: boolean) => void;
}

const ERROR_FADE_START_MS = 2000;
const ERROR_FADE_MS = 500; // keep in sync with the transition duration on .dream-recorder__error

export function DreamRecorder({ onSubmit, privacyNoticeShown, canRecord, onTypingChange }: DreamRecorderProps) {
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [errorLeaving, setErrorLeaving] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fadeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const clearTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const typing = draft.trim().length > 0;
  useEffect(() => { onTypingChange?.(typing); }, [typing, onTypingChange]);
  useEffect(() => () => {
    clearTimeout(fadeTimer.current);
    clearTimeout(clearTimer.current);
  }, []);

  function dismissError() {
    clearTimeout(fadeTimer.current);
    clearTimeout(clearTimer.current);
    setErrorLeaving(false);
    setError('');
  }

  function showError(msg: string) {
    clearTimeout(fadeTimer.current);
    clearTimeout(clearTimer.current);
    setError(msg);
    setErrorLeaving(false);
    fadeTimer.current = setTimeout(() => {
      setErrorLeaving(true);
      clearTimer.current = setTimeout(() => setError(''), ERROR_FADE_MS);
    }, ERROR_FADE_START_MS);
  }

  if (!canRecord) {
    return (
      <div className="dream-recorder dream-recorder--full">
        <p className="dream-recorder__full-msg">
          The garden is full for now. Visit a stone to remember it, rekindle it, or let it go, and a place will open for something new.
        </p>
      </div>
    );
  }

  const remaining = MAX_LENGTH - draft.length;
  const showCounter = draft.length >= COUNTER_THRESHOLD;

  function handleSubmit() {
    if (!draft.trim()) {
      showError('Write something first — even a few words.');
      textareaRef.current?.focus();
      return;
    }
    dismissError();
    onSubmit(draft);
    setDraft('');
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  }

  return (
    <div className="dream-recorder">
      <label htmlFor="dream-input" className="dream-recorder__label">
        Leave something here
      </label>
      <div className="dream-recorder__pill">
        <textarea
          id="dream-input"
          ref={textareaRef}
          className="dream-recorder__textarea"
          placeholder={PLACEHOLDER}
          value={draft}
          maxLength={MAX_LENGTH}
          rows={1}
          onChange={(e) => { setDraft(e.target.value); dismissError(); }}
          onKeyDown={handleKeyDown}
          aria-describedby={
            [showCounter ? 'dream-counter' : '', error ? 'dream-error' : '', !privacyNoticeShown ? 'dream-privacy' : '']
              .filter(Boolean).join(' ') || undefined
          }
        />
        <button
          className={`dream-recorder__submit${draft.trim() ? ' is-ready' : ''}`}
          onClick={handleSubmit}
          type="button"
          aria-label="Submit entry"
        >
          <FrameSprite
            name="send"
            fps={12}
            mode="loop"
            active={draft.trim().length > 0}
            className="submit__art"
            fallback={
              /* A watercolor crescent moon, used until icon-send/ art exists */
              <svg className="submit__moon" viewBox="0 0 24 24" aria-hidden="true">
                <defs>
                  <linearGradient id="moon-wash" x1="10%" y1="10%" x2="90%" y2="90%">
                    <stop offset="0%" stopColor="#fdf4de" />
                    <stop offset="100%" stopColor="#d8a85c" />
                  </linearGradient>
                </defs>
                <path
                  d="M8.5 4.2c4.9.9 8 5 7.4 9.6-.6 4.6-4.9 7.8-9.7 7.1 2.4 2 5.6 3 9 2.5C20.6 22.5 24.4 17 23.3 11.4 22.2 5.8 16.7 1.8 11 2.7c-.9.1-1.8.4-2.5.9z"
                  fill="url(#moon-wash)"
                />
              </svg>
            }
          />
        </button>
      </div>

      {showCounter && (
        <span id="dream-counter" className="dream-recorder__counter" aria-live="polite">
          {remaining} remaining
        </span>
      )}
      {error && (
        <span
          id="dream-error"
          className={`dream-recorder__error${errorLeaving ? ' is-leaving' : ''}`}
          role="alert"
        >
          {error}
        </span>
      )}
      {!privacyNoticeShown && (
        <p id="dream-privacy" className="dream-recorder__privacy">
          Your words stay in this browser.
        </p>
      )}
    </div>
  );
}
