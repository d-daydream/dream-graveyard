import { useEffect, useRef, useState } from 'react';
import { frames } from '../art/manifest';
import { FrameSprite } from '../art/FrameSprite';
import { prefersReducedMotion } from '../TIMING';

/**
 * Ambient background life from painted frames (see src/assets/art/README.md):
 *
 *   willow/       leaves swaying, loops
 *   grass/        grass and flowers swaying, loops
 *   ghost-drift/  a painted ghost sequence floating through, plays once per visit (optional)
 *
 * Every frame is a full-stage transparent image framed like the background, so
 * the painter works in place. A layer without art renders nothing. Separately,
 * a few small painted ghosts (the Guide Ghost's poses) wander the sky at random
 * sizes, depths and speeds.
 */

const DRIFT_MIN = 45_000;
const DRIFT_MAX = 100_000;

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Optional painted ghost-drift sequence, once every 45-100 s. */
function DriftingGhost() {
  const [playing, setPlaying] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  function schedule() {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPlaying(true), rand(DRIFT_MIN, DRIFT_MAX));
  }

  useEffect(() => {
    schedule();
    return () => clearTimeout(timer.current);
  }, []);

  function finish() {
    setPlaying(false);
    schedule();
  }

  if (!playing) return null;
  return (
    <FrameSprite name="ghost-drift" fps={12} mode="once" onEnd={finish} className="ambient-layer" />
  );
}

/** Painted ghost poses that wander the background. */
const WANDERERS = [
  'ghost', 'ghost-wave', 'ghost-letter', 'ghost-flower', 'ghost-sleep',
  'ghost-ponder', 'ghost-shy', 'ghost-sad', 'ghost-farewell',
];
const MAX_WANDERERS = 4;

interface Wanderer {
  id: number;
  src: string;
  size: number;      // px
  opacity: number;
  blur: number;      // px, farther ghosts are softer
  ms: number;        // time to cross the scene
  bobMs: number;
  bobPx: number;
  flip: 1 | -1;
  /** Four waypoints (vw / vh) the ghost eases through. */
  xs: number[];
  ys: number[];
}

type Behavior = 'hover' | 'meander' | 'rise' | 'cross';

/** Mostly lingering, drifting and rising; crossing the whole scene is the rare one. */
function pickBehavior(): Behavior {
  const r = Math.random();
  return r < 0.34 ? 'hover' : r < 0.64 ? 'meander' : r < 0.88 ? 'rise' : 'cross';
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function waypoints(b: Behavior): { xs: number[]; ys: number[]; secs: number } {
  const x = rand(8, 90);
  const y = rand(10, 62);
  if (b === 'hover') {
    // stays roughly where it appeared, bobbing about
    return {
      xs: [0, 1, 2, 3].map(() => clamp(x + rand(-3, 3), 4, 94)),
      ys: [0, 1, 2, 3].map(() => clamp(y + rand(-4, 4), 4, 74)),
      secs: rand(14, 22),
    };
  }
  if (b === 'meander') {
    // wanders in a slow random walk
    const xs = [x];
    const ys = [y];
    for (let i = 1; i < 4; i++) {
      xs.push(clamp(xs[i - 1] + rand(-20, 20), 4, 94));
      ys.push(clamp(ys[i - 1] + rand(-13, 13), 4, 72));
    }
    return { xs, ys, secs: rand(26, 40) };
  }
  if (b === 'rise') {
    // lifts like a wisp
    const drift = rand(-6, 6);
    return {
      xs: [0, 1, 2, 3].map((i) => clamp(x + drift * i + rand(-3, 3), 4, 94)),
      ys: [0, 1, 2, 3].map((i) => clamp(y + 18 - i * 11 + rand(-2, 2), -6, 76)),
      secs: rand(18, 26),
    };
  }
  // cross: one long pass, with a gentle arc
  const ltr = Math.random() < 0.5;
  const from = ltr ? -16 : 112;
  const to = ltr ? 112 : -16;
  const dy = rand(-12, 12);
  return {
    xs: [from, from + (to - from) / 3, from + ((to - from) * 2) / 3, to],
    ys: [y, y + dy * 0.2, y + dy * 0.8, clamp(y + dy, 4, 72)],
    secs: rand(26, 40),
  };
}

function makeWanderer(id: number): Wanderer | null {
  const names = WANDERERS.filter((n) => frames(n).length > 0);
  if (names.length === 0) return null;
  const name = names[Math.floor(Math.random() * names.length)];
  const depth = Math.random(); // 0 = far, 1 = near
  const { xs, ys, secs } = waypoints(pickBehavior());
  return {
    id,
    src: frames(name)[0],
    size: 28 + depth * 50,
    opacity: 0.22 + depth * 0.3,
    blur: (1 - depth) * 1.6,
    ms: secs * 1000 * (1.15 - depth * 0.3),
    bobMs: rand(3.2, 6.5) * 1000,
    bobPx: 6 + depth * 10,
    flip: xs[3] >= xs[0] ? 1 : -1,
    xs,
    ys,
  };
}

function WanderingGhosts() {
  const [list, setList] = useState<Wanderer[]>([]);
  const nextId = useRef(1);
  const count = useRef(0);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const spawn = () => {
      if (count.current < MAX_WANDERERS) {
        const w = makeWanderer(nextId.current++);
        if (w) {
          count.current += 1;
          setList((l) => [...l, w]);
        }
      }
      timer = setTimeout(spawn, rand(4000, 11000));
    };
    timer = setTimeout(spawn, 1800);
    return () => clearTimeout(timer);
  }, []);

  function remove(id: number) {
    count.current -= 1;
    setList((l) => l.filter((w) => w.id !== id));
  }

  return (
    <>
      {list.map((w) => (
        <div
          key={w.id}
          className="wanderer"
          aria-hidden="true"
          onAnimationEnd={(e) => {
            if (e.target === e.currentTarget) remove(w.id);
          }}
          style={{
            ['--w-size' as string]: `${w.size}px`,
            ['--w-op' as string]: w.opacity,
            ['--w-ms' as string]: `${w.ms}ms`,
            ['--x0' as string]: `${w.xs[0]}vw`,
            ['--x1' as string]: `${w.xs[1]}vw`,
            ['--x2' as string]: `${w.xs[2]}vw`,
            ['--x3' as string]: `${w.xs[3]}vw`,
            ['--y0' as string]: `${w.ys[0]}vh`,
            ['--y1' as string]: `${w.ys[1]}vh`,
            ['--y2' as string]: `${w.ys[2]}vh`,
            ['--y3' as string]: `${w.ys[3]}vh`,
          }}
        >
          <img
            className="wanderer__img"
            src={w.src}
            alt=""
            draggable={false}
            style={{
              ['--bob-ms' as string]: `${w.bobMs}ms`,
              ['--bob-px' as string]: `${w.bobPx}px`,
              ['--flip' as string]: w.flip,
              filter: `blur(${w.blur}px) drop-shadow(0 0 12px rgba(230, 220, 255, 0.3))`,
            }}
          />
        </div>
      ))}
    </>
  );
}

/** Soft light motes hanging in the air: each rises and sinks, sways and breathes on its own rhythm. */
const MOTE_COUNT = 26;

function FloatingMotes() {
  const [motes] = useState(() =>
    Array.from({ length: MOTE_COUNT }, (_, i) => {
      const near = Math.random();
      return {
        id: i,
        left: rand(2, 98),
        top: rand(6, 86),
        size: 16 + near * 44,
        warm: Math.random() < 0.65,
        opacity: 0.7 + near * 0.3,
        blur: (1 - near) * 1.2,
        bobMs: rand(5, 10) * 1000,
        swayMs: rand(7, 13) * 1000,
        glowMs: rand(2.8, 5.5) * 1000,
        delay: -rand(0, 10) * 1000,
        rise: 10 + near * 22,
        sway: 6 + near * 16,
      };
    }),
  );
  return (
    <div className="motes" aria-hidden="true">
      {motes.map((m) => (
        <span
          key={m.id}
          className="mote"
          style={{
            left: `${m.left}%`,
            top: `${m.top}%`,
            width: m.size,
            height: m.size,
            filter: `blur(${m.blur}px)`,
            ['--m-op' as string]: m.opacity,
            ['--bob-ms' as string]: `${m.bobMs}ms`,
            ['--sway-ms' as string]: `${m.swayMs}ms`,
            ['--glow-ms' as string]: `${m.glowMs}ms`,
            ['--m-delay' as string]: `${m.delay}ms`,
            ['--rise' as string]: `${m.rise}px`,
            ['--sway' as string]: `${m.sway}px`,
            ['--m-core' as string]: m.warm ? '255, 214, 140' : '205, 190, 255',
          }}
        >
          <span className="mote__core" />
        </span>
      ))}
    </div>
  );
}

/**
 * Low drifting mist: three soft, semi-transparent bands near the ground, each
 * moving at its own slow speed and height. Works even on touch, where the
 * pointer-driven parallax never triggers — a cheap, independent depth cue.
 */
function MistBands() {
  return (
    <div className="mist" aria-hidden="true">
      <span className="mist__band mist__band--far" />
      <span className="mist__band mist__band--mid" />
      <span className="mist__band mist__band--near" />
    </div>
  );
}

export function AmbientLayers() {
  if (prefersReducedMotion()) return null;
  return (
    <>
      <FloatingMotes />
      <FrameSprite name="willow" fps={8} mode="loop" className="ambient-layer ambient-layer--willow" />
      <FrameSprite name="grass" fps={8} mode="loop" className="ambient-layer ambient-layer--grass" />
      <MistBands />
      {frames('ghost-drift').length > 0 && <DriftingGhost />}
      <WanderingGhosts />
    </>
  );
}
