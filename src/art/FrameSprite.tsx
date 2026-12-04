import { useEffect, useState, type ReactNode } from 'react';
import { frames, preload } from './manifest';
import { prefersReducedMotion } from '../TIMING';

interface FrameSpriteProps {
  /** Art name, e.g. "ghost" or "stone-2". */
  name: string;
  fps?: number;
  /**
   * loop:   repeat forever
   * once:   play once, then rest on the last frame (or hand over to `then`)
   * static: show the first frame only
   */
  mode?: 'loop' | 'once' | 'static';
  /** Only play while true; otherwise rest on the first frame (e.g. icons on hover). */
  active?: boolean;
  /** After a `once` sequence ends, loop this art instead (e.g. "remember-idle"). */
  then?: string;
  onEnd?: () => void;
  className?: string;
  /** Shown when no art was supplied for `name`. Defaults to nothing. */
  fallback?: ReactNode;
}

/**
 * Plays a hand-painted frame sequence. With reduced motion it shows one still
 * frame (the last one for `once`, the first otherwise). Supplying a single image
 * makes it a still.
 */
export function FrameSprite({
  name,
  fps = 12,
  mode = 'loop',
  active = true,
  then,
  onEnd,
  className,
  fallback = null,
}: FrameSpriteProps) {
  const reduced = prefersReducedMotion();
  const [seq, setSeq] = useState(name);
  const [index, setIndex] = useState(0);

  // New art name: start over.
  useEffect(() => {
    preload(name);
    if (then) preload(then);
    setSeq(name);
    setIndex(0);
  }, [name, then]);

  const list = frames(seq);

  useEffect(() => {
    if (reduced || !active || mode === 'static' || list.length < 2) return;
    const looping = seq !== name || mode === 'loop';
    let cur = 0;
    setIndex(0);
    const id = setInterval(() => {
      cur += 1;
      if (cur >= list.length) {
        if (looping) {
          cur = 0;
        } else {
          clearInterval(id);
          onEnd?.();
          if (then && frames(then).length > 0) setSeq(then);
          return;
        }
      }
      setIndex(cur);
    }, 1000 / fps);
    return () => clearInterval(id);
  }, [seq, list, fps, mode, active, reduced, name, then, onEnd]);

  const base = frames(name);
  if (base.length === 0) return <>{fallback}</>;

  let shown = index;
  if (mode === 'static' || !active) shown = 0;
  else if (reduced) shown = mode === 'once' ? list.length - 1 : 0;

  return (
    <img
      className={className ? `sprite ${className}` : 'sprite'}
      src={list[Math.min(shown, list.length - 1)] ?? base[0]}
      alt=""
      aria-hidden="true"
      draggable={false}
    />
  );
}
