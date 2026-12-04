# Tasks — Dream Graveyard (6-hour P0)

Work in task order. Each task is self-contained and testable before the next begins. The milestone at the end of Task 5 is a **playable walkthrough**: write one entry, revisit it, choose an ending, and verify the result after refresh.

---

## Task 1 — Project scaffold and font

**Goal**: a runnable Vite + React + TypeScript project with CSS design tokens, the bundled serif font, shared types, and the test runner configured for Tasks 2–3. The existing `.kiro/` tree, specs, and reference image are preserved throughout.

**Steps**:
1. Scaffold into the existing repo root with `npm create vite@latest . -- --template react-ts`. The `--force` flag is not used; the tool merges into the existing directory. Confirm `.kiro/` and `specs/` are untouched after scaffolding.
2. Download EB Garamond WOFF2 (Regular + Italic weights) and commit to `src/assets/fonts/`.
3. Create `src/styles/fonts.css` with `@font-face` declarations for both weights. `font-display: swap`.
4. Create `src/styles/tokens.css` with all CSS custom properties from design.md (`--color-bg`, `--color-text`, `--color-amber`, `--color-stone`, `--color-lavender`, `--color-ghost`, `--color-ghost-shadow`, `--font-serif: 'EB Garamond', Georgia, serif`, etc.).
5. Import both stylesheets in `src/main.tsx`. Set `body { background: var(--color-bg); font-family: var(--font-serif); }`.
6. Create `src/types.ts` with `Dream`, `DreamId`, `DreamStatus`, and `DreamGraveyardApi` — the shared types consumed by Tasks 2 and 3.
7. Install Vitest, `@vitest/ui`, `jsdom`, and `@testing-library/react` as dev dependencies. Add `"test": "vitest run"` to `package.json` scripts. Configure `vitest.config.ts` with `environment: 'jsdom'`.
8. Write a minimal `src/smoke.test.ts` that imports from `src/types.ts` and asserts `true`. Confirm `npm test` passes.
9. Remove the Vite boilerplate from `App.tsx`; render `<div className="scene-root">Dream Graveyard</div>`. The scene background (reference-scene.png) is **visual reference only** at this stage — do not use it as a CSS background on the runtime stage. The scene background element is a placeholder `<div>` with `background: var(--color-bg)` for now; scenery, greeting, recorder, and Guide Ghost are each separate components added in Tasks 4–5.
10. `vite build` passes. No network requests in the bundle.

**Done when**: `npm run dev` shows "Dream Graveyard" on the midnight-blue background in EB Garamond (or Georgia fallback); `vite build` succeeds; `npm test` executes and passes the smoke test.

---

## Task 2 — `storage.ts` with `lastKnownGoodIds` and all tests

**Goal**: the complete persistence module, property-based tested, before any other state code.

**Steps**:
1. Create `src/storage.ts`. Export:
   - `loadDreams(): { dreams: Dream[]; startupCorrupted: boolean }` — reads `dream-graveyard:v1`, validates strictly (version, array shape, each field, uniqueness), returns `[]` + flag on any failure, sets `lastKnownGoodIds` to the loaded ids on success.
   - `saveDreams(dreams: Dream[]): boolean` — serializes and writes; on success updates `lastKnownGoodIds` to the passed ids, returns `true`; on any throw returns `false` without updating `lastKnownGoodIds`.
   - `isPersistedEntry(id: DreamId): boolean` — returns `lastKnownGoodIds.has(id)`.
2. Create `src/storage.test.ts`. Write and pass:
   - **Property 1a**: `loadDreams(saveDreams(D))` equals `D` for any valid array `D` (fast-check, ≥ 100 runs).
   - **Property 1b**: malformed bytes → `[]` + `startupCorrupted`, no throw (fast-check arbitrary strings).
   - **Property 1c**: well-formed but invalid JSON (wrong version, bad shape, duplicate ids/positions, out-of-range index, blank/over-length text) → `[]` + `startupCorrupted`, no throw.
   - **`lastKnownGoodIds` tracking**: after successful load, set equals loaded ids; after successful save, set equals saved ids; after failed save, set is unchanged; `isPersistedEntry` correct in each case.
   - **Never-persisted slot reuse**: create an entry in memory without saving it → `isPersistedEntry` returns false → remove it from the array and confirm its `positionIndex` is now allocatable.

**Done when**: `npm test` passes all `storage.test.ts` cases with no failures.

---

## Task 3 — `useDreamGraveyard` hook and remaining property tests

**Goal**: the complete state hook, wired to `storage.ts`, passing all correctness-property tests.

**Steps**:
1. Define `Dream`, `DreamId`, `DreamStatus` types in `src/types.ts`.
2. Create `src/useDreamGraveyard.ts`. Implement the full `DreamGraveyardApi` interface from design.md:
   - `recordDream`, `openEntry`, `closeEntry`, `chooseRemember`, `chooseRekindle`, `beginRelease`, `confirmRelease`, `retryRelease`.
   - `confirmRelease` branch: if `isPersistedEntry(id)` → persist-first (saveDreams before state change, failure → `releaseState: "persist-failed"`); else → remove from memory directly, free slot, skip saveDreams.
   - `releaseState: "idle" | "confirming" | "persist-failed"`.
   - `lastKnownGoodIds` updated via `storage.ts` on every successful save or load.
3. Create `src/useDreamGraveyard.test.ts`. Write and pass:
   - **Property 2a** (saved entry): `confirmRelease` calls `saveDreams` before state mutation; on success dream removed and position freed; on injected failure dream retained, position occupied, `releaseState === "persist-failed"`.
   - **Property 2b** (never-persisted entry): `confirmRelease` removes from state without calling `saveDreams`; slot freed immediately; next `recordDream` can use it.
   - **Property 3**: `canRecord` ↔ `|dreams| < 8`; `recordDream` on full store is a no-op.
   - **Property 4**: status idempotence (Remember/Rekindle sequences, no duplicates).

**Done when**: `npm test` passes all hook tests with no failures.

---

## Task 4 — Scene background and positions

**Goal**: the static painted scene with the eight slot positions defined; only grave plots for recorded entries are rendered, not all eight up front.

**Steps**:
1. Copy `reference-scene.png` to `src/assets/scene-bg.png` as the runtime background image — this contains **scenery only** (sky, moon, path, gate, ground). Greeting text, the recorder, and the Guide Ghost are **not** part of this image; they are separate components layered on top.
2. Create `src/positions.ts` with the 8 `{ x, y, scale }` entries from design.md. Front row scale ≈ 1.0, back row ≈ 0.7. These are the available slots; they carry no interactive element until an entry occupies them.
3. Create `src/components/SceneBackground.tsx`: a `<div>` covering the full stage with `background-image: url(scene-bg.png)`, `background-size: cover`, `position: absolute; inset: 0`.
4. Create `src/components/GraveyardScene.tsx`. Stage: `position: relative`, `aspect-ratio: 16/9` (desktop), `aspect-ratio: 3/4` (mobile portrait < 480 px). Render `SceneBackground`. Accept a `dreams` prop.
5. Create `src/components/GravePlot.tsx`: a `<button>` with the flat rectangular inline SVG stone-plot shape, positioned via `left: x%; top: y%`, `--stone-scale` on the inner wrapper, button min 44 × 44 px, `aria-label="Open entry: [first ~5 words]"`. **Only render a `GravePlot` for each dream that has been recorded** — empty slots have no interactive element.
6. For the full-capacity mobile and keyboard tests in Task 8, use **eight seeded entries** in a test fixture (not in production) so all eight positions can be verified.
7. At 360 × 640, 390 × 844, and 768 × 1024 with eight seeded entries: all eight buttons are in the viewport, non-overlapping, ≥ 44 × 44 px. Adjust `positions.ts` until verified.

**Done when**: the scene renders with the reference-image background; a recorded entry produces one `GravePlot` at its position; an empty graveyard shows no buttons; reachability with eight seeds passes at all three test viewports.

---

## Task 5 — DreamRecorder, Guide Ghost, and Milestone 1

**Goal**: a visitor can write one entry, see it appear, revisit it in the modal, choose an ending (Remember, Rekindle, or Release), and verify the result after a page refresh. This is the **Milestone 1 playable walkthrough**.

**Steps**:
1. Create `src/components/DreamRecorder.tsx`: pill `<textarea>`, placeholder **"A wish, a regret, or something you're ready to let go of…"**, `maxLength={280}`, char counter visible at 240+, submit arrow, one-time privacy notice below ("Your words stay in this browser."). Renders inline in the scene at `position: absolute` left half, never overlapping ghost/gate.
2. Create `src/components/GuideGhost.tsx`: inline SVG ghost with float/lantern-sway/shy-tilt keyframes. Ghost body `#F0EEF8`, lavender shadow `#C0B8D8`, amber lantern. Companionship lines rendered as `<p>` beside the ghost. Reduced-motion: `animation: none`.
3. Wire `useDreamGraveyard` to `App.tsx`. Pass `dreams`, `canRecord`, `recordDream`, `openEntry` to `GraveyardScene`.
4. On `recordDream`, the matching `GravePlot` appears (activate the button, animate `gravestone-settle` ~600 ms). Ghost says "Your words can rest here."
5. Create `src/components/EntryModal.tsx`: `role="dialog" aria-modal="true"`, `useFocusTrap` hook, verbatim text, entry spirit italic line, three action buttons with one-line descriptions, close ×. Escape closes.
6. Create `src/components/DreamActionChoices.tsx`: Remember / Rekindle / Release. Release shows confirmation ("Let these words go? This will remove them from this browser." / "Go back" / "Let them go"). Persist failure shows Retry / Go back and inline notice.
7. Implement Remember: `flower-bloom` keyframes, status → `remembered`, persists.
8. Implement Rekindle: `lantern-light` keyframes, status → `rekindled`, persists.
9. Implement Release: use `confirmRelease` (persist-first if saved, direct if not). On success: close modal, focus → recorder.
10. Create `src/components/FarewellMoth.tsx`: scene-level inline SVG, `moth-flight` keyframes (~2 s), `pointer-events: none`, mounts at captured position, unmounts on `animationend` (2.5 s fail-safe). Ghost says "Safe travels, little one."

**Milestone 1 manual verification** (do this before marking done):
- Write "Learn piano." → grave plot appears.
- Click the plot → modal opens, text visible verbatim.
- Choose Rekindle → lantern lights, modal closes.
- Reload → plot still lit.
- Reopen → choose Release → confirm → moth flies → plot gone.
- Reload → plot absent, slot accepts a new entry.

**Done when**: the walkthrough above passes manually, and `npm test` still passes all existing tests.

---

## Task 6 — Welcome timeline and opening animation

**Goal**: the overlapping opening choreography with the DreamRecorder usable in ≤ 4 s.

**Steps**:
1. Create `src/TIMING.ts`: export `const TIMING = { ambientLightDuration: 600, ghostFloatIn: 1200, ghostFloatInStart: 300, shyTiltDuration: 400, shyTiltStart: 1200, greeting1Start: 1400, greeting1Duration: 400, greeting2Start: 1800, greeting2Duration: 400, privacyStart: 2200, privacyDuration: 400, recorderStart: 2600, recorderDuration: 400, timeToInput: 3000 }`.
2. Add `phase: "light" | "ghost" | "greeting" | "ready"` to the hook. Phase advances on `setTimeout` driven by TIMING values.
3. Add CSS `@keyframes` and transition classes for each phase: amber light drift, ghost float-in, shy tilt, greeting fade-in, recorder fade-in.
4. Under `prefers-reduced-motion: reduce`: skip all phases, render final `ready` state immediately.
5. On return visits (dreams exist on load): phase starts at `ghost` and completes by 1 s.
6. Write example-based test: `TIMING.timeToInput <= 4000`; phase class sequence; reduced-motion → immediate `ready`.

**Done when**: the opening sequence plays on first visit in ≤ 3 s to usable input, and the test passes.

---

## Task 7 — Storage degraded banners and Scenario A/B/C flows

**Goal**: all three persistence error scenarios visible and manually verifiable.

**Steps**:
1. Add `startupCorrupted` banner: "The graveyard has forgotten everything — you can start again." Dismissed after first successful write.
2. Add `storageDegraded` banner: "Changes to your graveyard may last only for this visit." Persistent while flag is set.
3. For Scenario C (saved-entry Release persist failure): confirmation stays open; Retry and Go back visible; inline notice: "The words could not be removed from this browser yet. You can try again."
4. Add example-based tests: corrupt key → empty scene + startupCorrupted notice; `saveDreams` failure → storageDegraded banner, in-memory mutations continue; never-persisted Release → no Scenario C, slot freed.

**Done when**: all three error flows visible in the UI and tests pass.

---

## Task 8 — Keyboard focus, accessibility, and mobile reachability

**Goal**: every interaction reachable by keyboard; all eight slots Tab-reachable on mobile.

**Steps**:
1. Implement `useFocusTrap(ref, isOpen)` hook: Tab/Shift+Tab clamped to focusable children; scene `aria-hidden="true"` while modal open.
2. Verify three focus transitions: gravestone activate → focus to close ×; Escape → focus to gravestone; Release success → focus to recorder.
3. Add visible focus ring: `outline: 2px solid var(--color-amber); outline-offset: 2px` on all `<button>` and `<textarea>`. Ring outlines the full button, not the stone art.
4. At 360 × 640, 390 × 844, 768 × 1024 with **eight seeded entries** (from the Task 4 fixture): confirm all 8 buttons in viewport, non-overlapping, Tab-reachable. Update `positions.ts` if any fail.
5. Add keyboard navigation tests: Tab traversal, Escape closes, Enter opens, focus-trap holds.

**Done when**: all keyboard tests pass; manual Tab walk hits all 8 plots on a 390 × 844 viewport.

---

## Task 9 — Smoke checks and build verification

**Goal**: a shippable static bundle.

**Steps**:
1. `vite build` produces `dist/` with no errors or warnings.
2. `grep -r 'fonts.googleapis.com' dist/` → no matches (font is bundled).
3. `grep -r 'fetch\|XMLHttpRequest\|axios' src/` → no matches.
4. No animation library in `package.json` (`framer-motion`, `gsap`, `animejs`, etc.).
5. Run the full test suite: all property-based and example-based tests pass.
6. Manual smoke at three viewports: scene loads, 8 plots visible, recorder focusable, modal opens and closes.

**Done when**: all checks pass. The app is ready to serve from `dist/`.

---

## Milestone Summary

| Milestone | Tasks | Deliverable |
|-----------|-------|-------------|
| **M1 — Playable walkthrough** | 1–5 | Write, revisit, end, verify after refresh |
| M2 — Animated entry | 6 | Opening choreography ≤ 4 s |
| M3 — Resilient storage | 7 | All three error flows visible |
| M4 — Accessible | 8 | Keyboard-complete, mobile-reachable |
| M5 — Shippable | 9 | Static `dist/`, all tests green |
