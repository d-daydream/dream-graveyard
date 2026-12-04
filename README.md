# 👻 Dream Graveyard 🪦

![The Guide Ghost in six moods: lantern, letter, flower, sleeping, pondering, waving](docs/ghosts.png)

*A lantern-carrying ghost walks you into a moonlit graveyard. Leave a wish, a regret, or
something you're finally ready to let go of. Then decide — not now, not ever on a
deadline — whether to **remember** it, **rekindle** it, or **release** it.*

Writing something down is already a complete visit. Nothing here asks you to resolve
anything.

![Dream Graveyard — a lantern-carrying ghost by a moonlit gate](docs/cover.png)

**Live:** [dream-graveyard.vercel.app](https://dream-graveyard.vercel.app/)

<p align="center">
  <img src="docs/screenshot-desktop.jpg" alt="Desktop: wish notes on the lawn, the Guide Ghost asking how to hold a new entry" width="68%">
  <img src="docs/screenshot-mobile.png" alt="Mobile: the same scene in a narrow layout, letter box docked at the bottom" width="24%">
</p>

---

## What this is

A single-scene, single-player web experience built for Kiroween. There's no account,
no server, no analytics — your words never leave your browser. The Guide Ghost greets
you, carries a lantern, and keeps you company, but it never speaks for anyone named in
what you write, never guesses how they felt, never nudges you toward closure.

Eight places in the graveyard. Eight small decisions you don't have to make quickly, or
ever.

| Choice | What happens |
|---|---|
| **Remember** | White flowers bloom beside your words. They stay, unchanged, for as long as you want. |
| **Rekindle** | An amber lantern lights. The hope carries forward, still burning. |
| **Release** | A paper moth lifts your words from the stone and carries them away — gently, and on confirmation only. |

## Tech stack

- **React 19 + TypeScript + Vite** — static, client-only, no router
- **CSS `@keyframes`** for every animation — no animation library
- **`localStorage`** for persistence — no backend, no network calls in `src/`
- **Vitest + Testing Library + fast-check** for tests (property-based tests on the
  storage and state layers)
- **oxlint** for linting

## Getting started

```bash
npm install
npm run dev       # http://localhost:5173
```

```bash
npm test          # vitest run
npm run lint      # oxlint src
npm run build     # tsc -b && vite build
```

## How it's put together

One custom hook, `useDreamGraveyard()`, is the single source of state — dreams, the
opening choreography's `phase`, the entry modal, and the release flow all come from it.
Everything else is a flat tree of presentational components reading from it.

```
src/
  useDreamGraveyard.ts   state machine: record / open / remember / rekindle / release
  storage.ts             localStorage read-write, with lastKnownGoodIds tracking
  positions.ts           the eight fixed grave-plot coordinates
  TIMING.ts              the opening sequence's timing constants

  components/
    GraveyardScene.tsx   the stage: background, ghost, grave plots, recorder
    GuideGhost.tsx        the ghost's pose + dialogue + quick-reply choices
    GravePlot.tsx          one recorded entry, at its fixed position
    DreamRecorder.tsx       the letter box you write into
    EntryModal.tsx           opens on a plot: Remember / Rekindle / Release
    AmbientLayers.tsx         wandering ghosts, light motes, drifting mist
    AboutButton.tsx            "what is this graveyard?"

  art/
    manifest.ts          reads every frame sequence out of assets/art/ by name
    FrameSprite.tsx        plays a sequence, or shows one still, or the final frame
                            under prefers-reduced-motion

  assets/art/             every picture in the scene — see art/README.md
```

**Everything painted is a picture, not code.** The ghost, the grave notes' flower and
lantern marks, the ambient wanderers — all frame sequences dropped into
`src/assets/art/<name>/` and picked up automatically by `manifest.ts`. Nothing in the
scene is drawn with CSS or SVG paths; where art is missing, a quiet placeholder (a soft
glow, a plain shape) stands in so the app stays usable.

### Persistence, honestly

`storage.ts` is the only thing that touches `localStorage`, and it's built to fail
loudly in memory rather than silently lose your words:

- **Corrupt data on load** → an empty, fully usable graveyard, with a gentle notice
  instead of a crash.
- **A save fails mid-visit** → the in-memory state keeps every change; a banner says
  changes may not outlast this visit.
- **Release fails to persist** → *nothing is removed.* Release is persist-first: the
  entry is only taken out of memory after the deletion is confirmed written. On
  failure, the entry and its place are retained, and you're offered Retry or Go back.

### Reduced motion

Every animation — the ghost's float, the wandering background ghosts, the light motes,
the mist, the welcome sequence — has a static equivalent under
`prefers-reduced-motion: reduce`. Nothing in the experience depends on seeing it move.

## Testing

110 tests, three kinds:

- **Property-based** (fast-check, ≥100 runs each) on `storage.ts` and the release state
  machine — the persistence guarantees above are the kind of thing you want proven, not
  just spot-checked.
- **Reachability** across nine viewports (360×640 up to 1920×1080): all eight grave
  plots stay in-bounds, non-overlapping, and ≥44×44px.
- **Keyboard and focus**: Tab order, the entry modal's focus trap, Escape-to-close,
  focus restoration after Release.

## Scope

No backend, accounts, sharing, export, audio, or AI inference. No WebGL or canvas. See
`.kiro/specs/dream-graveyard/` for the original requirements and design notes — and its
design doc's status note for what's since diverged from the original plan.

---

*Your words stay in this browser. Nothing you write ever leaves it.*
