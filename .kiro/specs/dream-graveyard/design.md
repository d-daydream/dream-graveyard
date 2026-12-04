# Design Document — Dream Graveyard

> **Status note:** this document records the pre-build design contract (colors, copy,
> component shapes, animation names) as agreed before Task 1. Since Milestone 1 shipped,
> implementation has moved past several specifics here, most notably:
> - Gravestones, the Guide Ghost, and the farewell moth are **painted frame art**
>   (`src/assets/art/`, played by `FrameSprite`), not hand-authored inline SVG with
>   keyframes like `flower-bloom` / `lantern-light` / `moth-flight` / `ghost-float`.
>   Until stone art exists, an entry renders as a small paper wish-note in the grass
>   instead of an SVG plot shape.
> - The component tree has no separate `Gravestone` or `EntrySpirit` component; these
>   are `GravePlot` and an inline `ActionCard`/ghost line inside `EntryModal.tsx`.
> - `recordDream(text)` returns the new entry's `DreamId | null` (used to drive the
>   Guide Ghost's post-write dialogue), not `void`.
> - The Release confirmation copy reads "...remove them from this graveyard", not
>   "...this browser".
> - Added since this doc: an About popover ("What is this graveyard?"), ambient
>   background wanderers and light motes, and a multi-mood Guide Ghost with short
>   dialogue and quick-reply choices after writing an entry.
>
> The **Style Contract**, color palette, requirements, and correctness properties
> below still hold. Treat the rest of this document as the original intent, and the
> source in `src/` as the final word on exact implementation.

## Overview

Dream Graveyard is a single-page, static React + TypeScript + Vite application. One moonlit watercolor graveyard scene invites a visitor to leave a wish, a regret, something left unsaid, or something they feel ready to let go of — as a gravestone. All state lives in the browser via localStorage; no router, no backend, no network calls. The Guide Ghost — a small, round, cream-white watercolor ghost with two dark oval eyes, lavender shadows, and an amber lantern — welcomes the visitor and stays with them throughout.

The input prompt is **"A wish, a regret, or something you're ready to let go of…"** The privacy notice, shown once before first submission, reads **"Your words stay in this browser."** The Guide Ghost owns all companionship dialogue — the short predefined lines spoken beside the visitor ("I can sit with you for a while.", "Your words can rest here.", "Safe travels, little one.") — and never speaks on behalf of a named person, infers what that person felt, or suggests reconciliation. The entry spirit's own words, if any, refer only to the piece of writing itself (e.g. "I kept a little light on for you.").

The architecture is deliberately minimal for the 6-hour build budget: a flat component tree, one custom hook `useDreamGraveyard()` as the single state source, a thin `storage.ts` persistence module, and CSS `@keyframes` as the only animation technology. No animation libraries.

## Visual Reference

The approved reference image is the authoritative visual contract for the scene. All implementation decisions for color, composition, typography, and art style defer to it.

![Reference scene](./reference-scene.png)

**Scene composition (left → right, back → front):**
- Background wash: deep midnight-blue / indigo watercolor, heavily textured, no flat fills.
- Upper-right: crescent moon in a lighter sky haze; willow tree arching from the far right, its trailing branches framing the right half of the scene.
- Center-right mid-ground: ornate wrought-iron gate with stone pillars and flanking wildflower beds (lavender sprigs, lily-of-the-valley).
- Stone path: runs from the gate toward the viewer, lit warmly by the ghost's lantern; painterly flagstones.
- Lower-left: **flat, rectangular stone-edged grave plots** (not tall vertical headstones). The resting places are low, horizontal, ground-level stone borders — the interactive "gravestones" in the product are these flat plots.
- Wildflowers and grasses scattered throughout the ground plane in muted moss green and lavender.

**The Guide Ghost:**
- Soft white watercolor form, rounded, slightly translucent at the edges.
- Two dark oval eyes with a gentle, slightly droopy expression.
- Faint lavender-blue shadow on the lower body and sides.
- Holds an amber lantern at its left side; the lantern casts a warm glow that lights the stone path beneath it.
- Floats just right of center near the gate, in the mid-ground.

**Typography:**
- Typeface: serif (matches a humanist or old-style serif such as Garamond, EB Garamond, or Libre Baskerville). Never sans-serif.
- Color: warm cream / parchment (`#E8D9B5` approximately). Never pure white.
- Hierarchy: small label "Dream Graveyard" top-left; large display heading "Welcome, dreamer."; subtitle "What have you left unfinished?" at roughly half the heading size.
- Text sits in the left half of the scene, leaving the right half for the illustrated scene.

**Input (DreamRecorder):**
- Pill / capsule shape with a rounded border in a muted warm tone.
- Placeholder text **"A wish, a regret, or something you're ready to let go of…"** in parchment/cream palette at reduced opacity.
- Arrow (→) submit button at the right end of the pill, same warm color.

**Color palette (from the reference):**

| Role | Approximate value |
|------|------------------|
| Background sky | `#1E1F3A` (midnight blue-indigo) |
| Ground / moss | `#2D3B2A` (dark moss green) |
| Lantern amber glow | `#F5A623` |
| Stone path / plot borders | `#8A8070` (muted warm grey) |
| Text / UI chrome | `#E8D9B5` (parchment cream) |
| Lavender accents | `#A898C8` |
| Ghost body | `#F0EEF8` (near-white with cool undertone) |
| Ghost shadow | `#C0B8D8` (lavender) |

These are sampled approximations; the reference image is the ground truth. No flat, fully-saturated fills anywhere in the scene.

## Style Contract: a healing fairy-tale watercolor world

Everything in the product belongs to one gentle, healing, fairy-tale watercolor world. This applies to every element: scenery, characters, UI chrome, buttons, text, icons, modals, notices, and every animation. New work is checked against this list before it ships.

- **Edges and shapes**: soft, slightly wobbly, hand-painted. Use the shared `wc-edge` / `wc-bleed` filters on art and on painted borders. No hard geometric shapes, no pixel-perfect rectangles or circles.
- **Color**: pigment, not flat fill. Gradients that pool darker at the rim, paper grain, translucent washes. Palette: midnight indigo, lavender, warm amber lantern light, cream, moss green, pale stone.
- **Light**: warm, glowing, and local (lanterns, fireflies, moonlight). Light spreads and flickers softly; it never snaps on.
- **Motion**: slow, floaty, and kind. Easing with a little overshoot for blooms and pops, gentle drifting and breathing for ambient motion. Nothing mechanical, abrupt, or fast. Every animation has a reduced-motion version that shows the end state.
- **Typography**: Cormorant Garamond for display and entry text, EB Garamond for UI text, both bundled locally. Italic for the voice of the ghost and the spirit.
- **Controls**: painted, not default. No system-styled buttons, scrollbars of a different style, or sharp-cornered panels.
- **Ambient life**: willow, grass, and drifting ghosts are hand-painted frame animations in the same style (see `src/assets/ambient/README.md`).

## Typography and UI Chrome

All text in the scene uses a **humanist serif** typeface bundled locally as a web font (WOFF2). `Georgia` is the CSS fallback — never a sans-serif. EB Garamond (preferred) or Libre Baskerville are the candidates; the chosen font file is committed to `src/assets/fonts/` and declared with `@font-face` in `src/styles/fonts.css`. No Google Fonts CDN import.

- **Title label** ("Dream Graveyard"): small-caps or regular weight, ~14 px, parchment cream, top-left of the scene.
- **Heading** ("Welcome, dreamer."): display size (~56–72 px desktop, ~36 px mobile), normal weight, parchment cream.
- **Subheading** ("What have you left unfinished?"): ~28–36 px desktop / ~20 px mobile, same color, lighter weight.
- **DreamRecorder pill**: same serif, ~16 px, parchment cream placeholder text at 50% opacity; pill border `1.5px solid rgba(232,217,181,0.4)`; background `rgba(10,10,30,0.4)` for legibility over the scene. Placeholder reads **"A wish, a regret, or something you're ready to let go of…"**
- **Submit arrow** (→): same parchment cream, ~18 px.
- **Modal / panel text**: same serif throughout. The visitor's verbatim entry text is ~18 px normal weight; the entry spirit line is italic ~15 px; action button labels ~15 px.
- **CSS custom properties** (defined in `:root`):

```css
--color-bg:        #1E1F3A;
--color-ground:    #2D3B2A;
--color-amber:     #F5A623;
--color-stone:     #8A8070;
--color-text:      #E8D9B5;
--color-lavender:  #A898C8;
--color-ghost:     #F0EEF8;
--color-ghost-shadow: #C0B8D8;
--font-serif:      'EB Garamond', Georgia, serif;
```

## Architecture

### Shape

- **Single-page React app**, no router. One graveyard scene with the DreamRecorder inline in the scene and a modal overlay only for revisiting an existing entry.
- **State**: one custom hook `useDreamGraveyard()` (React `useState` + `useReducer` internally), passed down via props. The tree is two layers deep; no context needed.
- **Persistence**: a thin `storage.ts` module exporting `loadDreams()` / `saveDreams()`, wrapping localStorage with a version key, shape validation, and failure flags. The React layer never touches `localStorage` directly.
- **Animation**: CSS `@keyframes` only, on `transform` and `opacity`. Sequencing is driven by class names and a small `phase` state in the hook.

## Components and Interfaces

### Component Tree

```mermaid
graph TD
    App[App] --> Scene[GraveyardScene]
    App --> Modal[EntryModal]
    Scene --> Background[SceneBackground]
    Scene --> Ghost[GuideGhost]
    Scene --> Stones[Gravestone xN]
    Scene --> Recorder[DreamRecorder]
    Scene --> Moth[FarewellMoth]
    Modal --> Panel[EntryPanel]
    Panel --> Spirit[EntrySpirit]
    Panel --> Choices[DreamActionChoices]
    App -.uses.-> Hook[useDreamGraveyard]
    Hook -.uses.-> Storage[storage.ts]
```

- **`App`** — mounts the hook, renders scene + modal.
- **`GraveyardScene`** — the painted environment: background, ghost, gravestones, the inline recorder, and the scene-level `FarewellMoth`. Owns the opening choreography via `phase`.
- **`SceneBackground`** — painted layers (sky, moon, willow, gate, path) as a single PNG/SVG asset plus decorative SVG overlays.
- **`GuideGhost`** — the Kiro ghost, inline SVG, CSS float / lantern-sway / shy-tilt animations. Speaks all companionship lines.
- **`Gravestone`** ×N — one per stored dream at its `positionIndex`. A `<button>` wrapping inline SVG; renders flowers or lit lantern from `status`. The shape matches the reference: a **flat, rectangular stone-edged plot** (horizontal ground-level border), not a tall vertical headstone.
- **`DreamRecorder`** — inline in the scene (not in a modal). Pill-shaped `<textarea>`, 280-char limit, live counter, submit arrow, one-time privacy notice. Replaced by the full-graveyard message when `canRecord === false`.
- **`EntryModal`** — `role="dialog" aria-modal="true"` scrim + centered panel, opened only when a visitor activates a gravestone. Focus is trapped inside while open (see Keyboard Focus Behavior).
- **`EntryPanel`** — visitor's verbatim text, entry spirit line, three action buttons, close (×).
- **`EntrySpirit`** — the awakened spirit of the writing; inline SVG adapting the Guide Ghost body at smaller scale. Its words refer to the writing itself.
- **`DreamActionChoices`** — Remember / Rekindle / Release (+ Release confirmation step, which on persist failure also offers Retry).
- **`FarewellMoth`** — a scene-level absolutely-positioned inline SVG rendered by `GraveyardScene`, **not** by `Gravestone` or `EntryPanel`. On successful Release it is mounted at the captured pixel position of the released stone and runs `moth-flight` keyframes up-right off-screen (~2 s). Because it is scene-level and starts from a captured position, the farewell plays correctly regardless of when the gravestone leaves the DOM.

### The Guide Ghost

The ghost matches the reference image and R1: a small, round, near-white watercolor form (`#F0EEF8`) with faint lavender-blue shadow on the lower body and sides (`#C0B8D8`), two dark oval eyes with a slightly droopy gentle expression, and an amber lantern held at its left side. The lantern emits a warm radial glow that illuminates the stone path beneath it. Rendered as inline SVG:

- **Rounded body path** with layered semi-transparent fills: near-white base, lavender shadow layer on the lower/side body, slight transparency at the outer edges for the watercolor bleed.
- **Two dark oval eyes** — simple dark ellipses, slightly droopy.
- **Amber lantern**: a small dark metal frame path (`#3A2E1A`) with a radial amber glow (`radial-gradient` from `#F5A623` to transparent) emanating below/around it; the glow is a separate `<circle>` or `<ellipse>` with a low-opacity amber fill to suggest light cast on the path.
- **Watercolor texture**: `feTurbulence` + `feDisplacementMap` SVG filter applied to the body fill group, giving edges and fill a soft hand-painted bleed. Applied to static `<defs>` only; disabled under `prefers-reduced-motion: reduce` to avoid GPU cost.

CSS animations (each on its own group, one `transform` per element):

```css
@keyframes ghost-float {   /* 4s ease-in-out infinite */
  0%, 100% { transform: translateY(0); }
  50%      { transform: translateY(-10px); }
}
@keyframes lantern-sway {  /* 3s ease-in-out infinite */
  0%, 100% { transform: rotate(-4deg); }
  50%      { transform: rotate(4deg); }
}
@keyframes shy-tilt {      /* once, on welcome */
  0%, 100% { transform: rotate(0deg); }
  50%      { transform: rotate(8deg); }
}
```

Under `prefers-reduced-motion: reduce`, all idle animations are suppressed (`animation: none`) and the final static pose is rendered. Expression changes are class-driven variants (`ghost--welcome-tilt`, `ghost--idle`, `ghost--farewell`) on the same SVG component.

## Welcome Timeline

The opening animation overlaps so the DreamRecorder is usable within four seconds of the first visible frame. All durations are encoded in one `TIMING` constant and covered by a unit test (`TIMING.timeToInput <= 4000`).

| Elapsed | Event |
|---------|-------|
| 0 ms | First painted frame visible (scene background) |
| 0–600 ms | Amber light appears at path end, drifts forward (`translate` keyframes, 600 ms) |
| 300–1500 ms | Guide Ghost floats in from gate side (overlapping the light drift, 1200 ms) |
| 1200–1600 ms | Ghost shy-tilt plays (400 ms) |
| 1400–1800 ms | First greeting line "Welcome, dreamer." fades in (`aria-live="polite"`, 400 ms) |
| 1800–2200 ms | Second greeting line "What have you left unfinished?" fades in (400 ms) |
| 2200–2600 ms | Privacy notice "Your words stay in this browser." fades in below the greeting (one-time, hidden after first submission) |
| 2600–3000 ms | DreamRecorder pill fades in and becomes interactive (400 ms) |
| **≤ 3000 ms** | **Input usable — well within the 4-second budget** |

Under `prefers-reduced-motion: reduce`: the ghost, full greeting, privacy notice, and recorder appear immediately at frame 0, skipping all choreography.

On return visits (saved dreams present): gravestones render immediately with no entrance animation; the ghost floats in quickly (600 ms); the greeting and recorder are present by 1 s.

## Eight-Slot Mobile Layout

Eight gravestone positions are defined as percentage coordinates `(x%, y%)` in `positions.ts`. The scene uses a fixed aspect ratio (`aspect-ratio: 16/9` on desktop, `aspect-ratio: 3/4` on mobile portrait < 480 px) so percentages remain stable.

**Position grid (approximate; exact values in `positions.ts`):**

| Index | Desktop x%, y% | Role |
|-------|---------------|------|
| 0 | 15%, 72% | back-left |
| 1 | 25%, 68% | back-center-left |
| 2 | 60%, 68% | back-center-right |
| 3 | 72%, 72% | back-right |
| 4 | 10%, 85% | front-left |
| 5 | 28%, 83% | front-center-left |
| 6 | 55%, 83% | front-center-right |
| 7 | 70%, 86% | front-right |

On the `3/4` mobile portrait layout the front row (indices 4–7) expands to full width at ~84–90% y, and the back row (0–3) sits at ~65–72% y. Painter's algorithm: stones at higher `y%` are later in DOM order and visually overlap earlier ones; DOM order matches visual z-order for tab navigation.

**Scaling on mobile: only the stone artwork scales, not the buttons.** The `<button>` hit area and tap target stay at their full size (≥ 44 × 44 CSS px per WCAG 2.5.5) at every breakpoint; the inner SVG stone is scaled down via a CSS `--stone-scale` custom property on the inner wrapper. This guarantees all eight gravestone buttons remain reachable and comfortably tappable on mobile, and the focus ring outlines the full-size button, not the shrunken art.

**Reachability verification is part of the build checklist**: at 360 × 640, 390 × 844, and 768 × 1024 viewports, all eight buttons (a) are within the viewport, (b) have non-overlapping hit areas, and (c) receive visible focus with sequential Tab. Any failing position is adjusted in `positions.ts` and re-verified.

## Modal Keyboard Focus Behavior

When a visitor activates a gravestone (click or Enter):

1. `EntryModal` opens. Focus moves to the first interactive element inside (the close × button, visually top-right, first in DOM order).
2. **Focus trap**: Tab and Shift+Tab cycle only among focusable elements inside `EntryModal`. No focus escapes to the scene behind the scrim.
3. Escape (or click ×) closes the modal. Focus returns to the activating gravestone.
4. After a successful Release: the modal closes immediately (the entry has already been removed from UI state), focus moves to the DreamRecorder textarea (or the full-graveyard notice if `canRecord === false`), and the scene-level `FarewellMoth` animates from the captured stone position. Focus is on the recorder while the moth flies — the two are independent.
5. While the Release confirmation shows a persist failure, the modal stays open and focus stays inside it.
6. The focus trap is implemented with a small `useFocusTrap(ref, isOpen)` hook that listens for `keydown` Tab events and clamps focus to the first/last focusable child. No third-party library.

The scrim element carries `aria-hidden="false"` only when the modal is open; the scene behind it carries `aria-hidden="true"` while the modal is open, so screen readers navigate only inside the modal.

## Complete Visit Walkthrough

**Arrival** — the overlapping welcome timeline plays (see above). The pill recorder fades in with the placeholder "A wish, a regret, or something you're ready to let go of…" and the privacy notice below it.

**Writing an entry** — the visitor types in the recorder. The live char counter appears when the draft reaches 240 characters (`maxLength={280}`). Whitespace-only drafts keep the recorder open with a gentle inline prompt. On submit, `recordDream(text)` validates, allocates the lowest free `positionIndex`, appends the dream (`status: "resting"`), saves, and the Guide Ghost says: "Your words can rest here." The new gravestone settles in (`gravestone-settle`: fade + slight downward translate, ~600 ms). The recorder stays open for the next entry, or is replaced by the full-graveyard message if `canRecord === false`.

**Opening an entry (revisit)** — the visitor activates a gravestone. `EntryModal` opens. Inside: verbatim entry text at top; the entry spirit's predefined italic line below, referring to the writing itself (e.g. "I kept a little light on for you."); the Guide Ghost's companionship line in its own voice near the panel ("I can sit with you for a while."); three buttons (Remember, Rekindle, Release) each with a one-line effect description; and the close × button. Closing (× or Escape) returns to the scene with entry and status intact; focus returns to the gravestone.

**Remember** — small ivory flowers bloom beside the gravestone via `flower-bloom` keyframes. Status → `remembered`. On return visits, flowers are static. The Guide Ghost may offer a short companionship line.

**Rekindle** — amber lantern lights beside the gravestone via `lantern-light` keyframes (glow opacity 0 → 1). Status → `rekindled`. On return visits, lantern is static. Re-choosing between Remember/Rekindle later swaps the decoration to match the new status — never duplicates.

**Release (persist-first for saved entries; direct for never-persisted)** — the confirmation step in the panel reads "Let these words go? This will remove them from this browser." with "Go back" and "Let them go."

**Path A — saved entry** (`isPersistedEntry(id) === true`):

1. **Capture** the grave plot's current pixel position (`getBoundingClientRect` relative to the scene) before anything is removed.
2. **Persist first**: call `saveDreams()` with the entry removed, before any in-memory state change. If it returns `false`, nothing is removed: the entry and its slot are retained, the confirmation stays open and now offers **Retry** and **Go back** (see Scenario C).
3. **On success**, only then: remove the entry from in-memory state, update `lastKnownGoodIds`, close the modal, move focus to the DreamRecorder.
4. Mount the scene-level `FarewellMoth` at the captured position; `moth-flight` keyframes run (~2 s). The Guide Ghost shows: "Safe travels, little one."

**Path B — never-persisted entry** (`isPersistedEntry(id) === false`):

1. **Capture** the grave plot's pixel position.
2. Remove the entry directly from in-memory state. No `saveDreams` call — the entry was never written to storage, so there is nothing to delete from it.
3. Close the modal, move focus to the DreamRecorder (or full-graveyard notice). The freed slot is immediately available.
4. Mount `FarewellMoth` from the captured position; farewell plays identically to Path A.

Under `prefers-reduced-motion: reduce`: on success (either path) the modal closes and the farewell is shown immediately.

## Three Critical Persistence Scenarios

These three scenarios are the highest-priority correctness surface within the 6-hour budget. `storage.ts` is built and tested before any other module.

### Scenario A — Corrupt startup data

`loadDreams()` reads the localStorage key and validates strictly: `version === 1`, `dreams` is an array, each entry has valid `id`, `text` (1–280 non-whitespace chars), `status` (`resting | remembered | rekindled`), `positionIndex` (0–7, unique), no duplicate ids. Any parse error or shape violation → return `[]` with `startupCorrupted: true`. Scene renders empty with: "The graveyard has forgotten everything — you can start again." Writing is not blocked. The notice is dismissed after first successful submission.

### Scenario B — Failed save mid-visit

`saveDreams()` returns `boolean`. On any `localStorage.setItem` throw (quota exceeded, private browsing), it catches, sets `storageDegraded: true`, and returns `false`. The in-memory state keeps all mutations. A persistent banner appears in the scene: "Changes to your graveyard may last only for this visit." Subsequent mutations keep trying; `storageDegraded` stays set for the session.

### Scenario C — Failed persistent deletion on Release (saved entry)

Applies only when `isPersistedEntry(id) === true`. Release is **persist-first**: `confirmRelease` calls `saveDreams()` with the entry removed before touching in-memory state. If that save fails:

- The entry is **retained** in memory and its position stays occupied — no partial release.
- `storageDegraded` is set; the scene banner from Scenario B appears.
- The Release confirmation step stays open and now offers **Retry** (re-attempts the persisted deletion) and **Go back** (returns the panel unchanged, entry intact, focus on the Release button).
- A short inline notice in the panel explains: "The words could not be removed from this browser yet. You can try again."

A **never-persisted entry** (`isPersistedEntry(id) === false`) is released directly from memory and always succeeds — it never reaches the persist-first path and is therefore not subject to Scenario C. Its slot is freed immediately.

## Scene Layering

Back to front (DOM order = painter's algorithm):

1. **Painted background** — single wide PNG or SVG (sky, moon, path, gate). `position: absolute; inset: 0`. Rendered by `SceneBackground`.
2. **Mid-ground details** — willow branches, iron gate, stone path — either baked in or separate `pointer-events: none` SVG overlays.
3. **Ground plane + grave plots** — eight `<button>`-wrapped inline SVGs (flat rectangular stone-edged plots) at their `(x%, y%)` positions; higher `y%` = later in DOM = visually in front. The inner stone art scales via `--stone-scale`; the button itself never shrinks below 44 × 44 px.
4. **Guide Ghost** — above gravestones in z-order, inline SVG, floating on the stone path.
5. **DreamRecorder** — `position: absolute` in the left half of the scene; real `<label>` + `<textarea>`, never overlapping the ghost or gate.
6. **FarewellMoth** — scene-level, `pointer-events: none`, mounted only during the farewell.
7. **EntryModal** — full-viewport scrim + centered panel, only when a gravestone is activated.

**Text accessibility**: all greeting text, the prompt, the privacy notice, the char counter, and the full-graveyard message are real HTML elements (`<p>`, `<h1>`, `<span aria-live="polite">`), never embedded in SVG. Greeting region carries `aria-live="polite"`.

## Minimum Art Assets (Prioritized)

P0 assets block the experience; P1 assets enhance it. Under the 6-hour budget, complete P0 before touching P1.

| Priority | Asset | Format |
|----------|-------|--------|
| P0 | Scene background (sky, moon, path, gate) | Single PNG or SVG |
| P0 | Kiro ghost body + lantern | Inline SVG component |
| P0 | Grave plot base shape (flat rectangular stone border) | Inline SVG component |
| P0 | Ivory flower decoration (Remember) | Small inline SVG |
| P0 | Amber lantern decoration (Rekindle) | Inline SVG (reuses ghost lantern shape from `<defs>`) |
| P0 | Paper moth (Release farewell) | Inline SVG with `moth-flight` keyframes |
| P1 | Willow tree overlay | SVG or baked into background |
| P1 | Entry spirit (awakened ghost) | Inline SVG, adapted from ghost body |
| P1 | feTurbulence watercolor texture on ghost | SVG filter in `<defs>` |

**Reuse strategy**: the ghost SVG is authored once; class variants handle expressions. Gravestones share one component, scaled per position. The Kiro lantern is defined once in `<defs>` and instantiated for both the ghost and the Rekindle decoration. The moth is a minimal winged path, not a detailed illustration.

## Data Models

### Types

```ts
type DreamStatus = "resting" | "remembered" | "rekindled"; // released entries are deleted entirely
type DreamId = string; // crypto.randomUUID()

interface Dream {
  id: DreamId;
  text: string;           // 1–280 chars, non-whitespace
  status: DreamStatus;
  positionIndex: number;  // 0–7, unique among stored dreams
  createdAt: number;      // epoch ms
  resolvedAt: number | null; // set when Remember or Rekindle is chosen
}
```

### LocalStorage

- Key: `dream-graveyard:v1`.
- Value: `JSON.stringify({ version: 1, dreams: Dream[] })`.
- Released entries are **deleted**, never stored with a "released" status.

### Tracking persisted entry IDs

`storage.ts` maintains a module-level `lastKnownGoodIds: Set<DreamId>` that is updated on every successful `loadDreams()` or `saveDreams()` call:

- After `loadDreams()` succeeds: `lastKnownGoodIds` is set to the ids of the returned dreams.
- After `saveDreams(dreams)` returns `true`: `lastKnownGoodIds` is set to the ids of the passed array.
- After `saveDreams` returns `false`: `lastKnownGoodIds` is not updated — it still reflects the last confirmed persisted state.
- `isPersistedEntry(id: DreamId): boolean` returns `lastKnownGoodIds.has(id)`.

This lets the hook distinguish **saved entries** (in `lastKnownGoodIds`) from **never-persisted entries** (created during a degraded session and never confirmed written to localStorage).

### The Hook Interface

```ts
interface DreamGraveyardApi {
  dreams: Dream[];
  canRecord: boolean;                   // dreams.length < 8
  phase: "light" | "ghost" | "greeting" | "ready";
  openEntryId: DreamId | null;          // which entry the modal is showing
  releaseState: "idle" | "confirming" | "persist-failed"; // persist-first Release flow
  storageFlags: { startupCorrupted: boolean; storageDegraded: boolean };
  privacyNoticeShown: boolean;          // true once first dream is saved
  recordDream(text: string): void;      // validate → allocate → append → saveDreams
  openEntry(id: DreamId): void;         // opens EntryModal
  closeEntry(): void;                   // no-op on dream state; restores focus
  chooseRemember(id: DreamId): void;
  chooseRekindle(id: DreamId): void;
  beginRelease(id: DreamId): void;      // shows confirmation step in modal
  retryRelease(id: DreamId): void;      // re-attempts persisted deletion (saved entries only)
  confirmRelease(id: DreamId): void;    // see Release sequence below
}
```

`confirmRelease` behaviour depends on whether the entry is persisted:
- **Saved entry** (`isPersistedEntry(id) === true`): persist-first — capture position → `saveDreams` without entry → on success remove from state, close modal; on failure set `releaseState: "persist-failed"`, retain entry and slot, offer Retry / Go back.
- **Never-persisted entry** (`isPersistedEntry(id) === false`): remove directly from in-memory state → close modal → mount `FarewellMoth` from captured position. No `saveDreams` call is needed because the entry was never written; the slot is immediately freed.

`confirmRelease` returns/throws nothing async to the UI; success and failure are observable through state.

## Correctness Properties

Four properties tested with property-based tests (vitest + fast-check, ≥ 100 runs each).

### Property 1 — Storage loader distinguishes valid, malformed, and invalid data

For any valid dream array `D`, `loadDreams(saveDreams(D))` equals `D` and reports no flags. For any **malformed** input (not parseable JSON at all), `loadDreams` returns `[]` with `startupCorrupted: true` without throwing. For any **invalid but well-formed JSON** (wrong `version`, non-array `dreams`, entries failing shape validation, duplicate ids or positions, out-of-range `positionIndex`, blank or over-length text), `loadDreams` likewise returns `[]` with `startupCorrupted: true` without throwing. The three input classes are generated and asserted separately: `saveDreams`-round-tripped valid data, arbitrary byte strings, and structurally-valid-but-invalid JSON documents.

**Validates: R5.1, R5.3**

### Property 2 — Release sequence is determined by persistence status

For any dream `d` where `isPersistedEntry(d.id) === true`: `confirmRelease(d)` calls `saveDreams()` with `d` removed and, on success, only then removes `d` from in-memory state, updates `lastKnownGoodIds`, closes the modal, and mounts `FarewellMoth` from the captured position. On save failure, the in-memory store is unchanged (dream retained, position occupied) and `releaseState` becomes `"persist-failed"`. At no point does the UI show the dream released while the persisted store still contains it.

For any dream `d` where `isPersistedEntry(d.id) === false` (never written to storage): `confirmRelease(d)` removes `d` from in-memory state immediately without calling `saveDreams()`. The freed position becomes available to the next `recordDream` call. This path never sets `releaseState: "persist-failed"`.

**Validates: R4.3, R5.1, Scenario C**

### Property 3 — Occupancy gate

`canRecord` is true if and only if `|D| < 8`. `recordDream` on a full store is a no-op. The full-graveyard message is shown exactly when `|D| === 8`.

**Validates: R2.3, R2.4**

### Property 4 — Status determines decoration, totally and idempotently

For any dream `d` and any sequence of Remember / Rekindle choices, the final status equals the last choice. The rendered decoration is exactly: `resting` → plain stone, `remembered` → flowers, `rekindled` → lit lantern. No sequence produces more than one decoration or more than one gravestone per dream.

**Validates: R4.1, R5.1**

## Error Handling Summary

| Situation | Behavior |
|-----------|----------|
| Corrupt startup data | `loadDreams` → `[]` + `startupCorrupted` notice; scene fully interactive |
| Save failure mid-visit (non-Release) | `saveDreams` returns `false`; in-memory state preserved; `storageDegraded` banner |
| Release of saved entry — persist failure | Entry retained with its slot; confirmation stays open; Retry / Go back offered |
| Release of saved entry — persist success | Entry removed from state after save; `lastKnownGoodIds` updated; modal closes; focus → recorder; moth flies |
| Release of never-persisted entry | Entry removed from memory directly; slot freed; moth flies; no persist call |
| Whitespace-only submission | Inline prompt; recorder stays open and focused |
| Full graveyard | `canRecord === false`; full-graveyard message shown; recorder hidden |
| Moth `animationend` missed | `setTimeout` fail-safe unmounts `FarewellMoth` and clears the farewell line |

## Accessibility

- **Gravestones**: `<button aria-label="Open entry: [first ~5 words]">`.
- **Greeting + prompt**: `<p aria-live="polite">` real HTML text.
- **Input**: `<label>` bound to `<textarea>`; char counter in `<span aria-live="polite">`.
- **Privacy notice**: rendered as a `<p>` beneath the recorder; hidden (`aria-hidden="true"`) after first submission.
- **Focus management**: see Modal Keyboard Focus Behavior.
- **Keyboard**: every interaction reachable with Tab / Enter / Escape. DOM order matches visual painter's order.
- **Visible focus ring**: `outline: 2px solid var(--amber); outline-offset: 2px;` — outlines the full-size button even when the stone art is scaled down.
- **Touch targets**: every `<button>` ≥ 44 × 44 CSS px; stone art scaling never shrinks the button.

## Testing Strategy

**Property-based** (vitest + fast-check, ≥ 100 runs, tagged `Feature: dream-graveyard, Property N`): the four Correctness Properties above. Run against pure modules — `storage.ts` and state transitions in the hook — no DOM.

**Example-based** (vitest + Testing Library):

- Opening choreography: `TIMING.timeToInput <= 4000`; phase class sequence; reduced-motion renders final welcome immediately.
- Recorder: live counter at 240+, `maxLength`, whitespace-only prompt, full-graveyard message at 8 entries.
- Entry modal: gravestone click/Enter opens modal; verbatim text; three buttons; Escape closes and restores focus to gravestone; focus trap holds.
- Endings: Remember flowers persist after reload; Rekindle lantern persists; successful Release of a saved entry removes the stone and the freed position accepts a new entry; a refresh immediately after confirmed Release finds the entry absent.
- Release persist-first (saved entry): `confirmRelease` calls `saveDreams` before state mutation (persistence spy fires before the gravestone unmounts); on injected save failure the entry stays, the confirmation remains open with Retry and Go back; Retry with the failure cleared completes the release; Go back returns the panel with the entry intact and focus on the Release button.
- Release of never-persisted entry: an entry created while `storageDegraded` is set (`isPersistedEntry(id) === false`) is released directly from memory without calling `saveDreams`; its `positionIndex` is freed and immediately available to `recordDream`; a subsequent `recordDream` occupies that slot successfully.
- `lastKnownGoodIds` tracking: after successful `loadDreams`, the set equals the loaded ids; after successful `saveDreams`, the set equals the saved ids; after a failed `saveDreams`, the set is unchanged from before the call; `isPersistedEntry` returns true for ids in the set and false for ids added only in memory after a failure.
- Farewell moth: mounted at the captured stone position after modal close; scene-level (not inside Gravestone); unmounts after `animationend` or the 2.5 s fail-safe; under reduced motion the farewell renders immediately with no `moth-flight`.
- Mobile reachability: at 360 × 640 / 390 × 844 / 768 × 1024, all eight gravestone buttons are in the viewport, non-overlapping, and Tab-reachable with visible focus; stone art is scaled down while button size stays ≥ 44 × 44 px.
- Focus rules: the focus transitions above, asserted via keyboard events.
- Storage flags: malformed key → empty scene + notice; well-formed but invalid JSON → same; `saveDreams` failure → banner, in-memory mutations continue.

**Smoke/build**: `vite build` succeeds; no network calls in source; no animation libraries in `package.json`.

Visual qualities (watercolor feel, composition, ghost charm) are human-review items.

## Out of Scope

No backend, accounts, sharing, export, routing, audio, editing, or AI inference. No Kiro Crew integration. No WebGL, canvas, or animation libraries.

## Risks

| Risk | Mitigation |
|------|------------|
| `feTurbulence` filter GPU cost | Apply to `<defs>` only; disable under reduced motion; gradient fallback |
| 4-second opening budget | All durations in one `TIMING` constant; unit-tested |
| localStorage edge cases | Build + test `storage.ts` first; all other code consumes validated state |
| Eight positions overlap at odd sizes | Fixed aspect-ratio stage; only stone art scales on mobile; three-viewport reachability checklist |
| Art exceeds 6-hour budget | P0/P1 split; ghost starts as simple shapes; `feTurbulence` and EntrySpirit are P1 |
| Moth timing coupling to gravestone DOM | `FarewellMoth` is scene-level, started from a captured position — decoupled by design |
| Persist-first Release feels slower | Save is synchronous localStorage; sub-frame in practice; Retry path covers the rare failure |
| Bundled font missing at build | Committed to `src/assets/fonts/`; `Georgia` fallback ensures readable text even if the font fails to load |
