/** Opening choreography timings (ms from page load). Phases overlap; see design.md. */
export const TIMING = {
  ambientLightDuration: 600,
  ghostFloatInStart: 300,
  ghostFloatIn: 1200,
  shyTiltStart: 1200,
  shyTiltDuration: 400,
  greeting1Start: 1400,
  greeting1Duration: 400,
  greeting2Start: 1800,
  greeting2Duration: 400,
  privacyStart: 2200,
  privacyDuration: 400,
  recorderStart: 2600,
  recorderDuration: 400,
  /** Recorder is interactive at this time. Must be <= 4000. */
  timeToInput: 3000,
} as const;

/** Phase start times (ms). Return visits skip straight to the ghost phase. */
export const PHASE_AT = {
  ghost: TIMING.ghostFloatInStart,
  greeting: TIMING.greeting1Start,
  ready: TIMING.timeToInput,
} as const;

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}
