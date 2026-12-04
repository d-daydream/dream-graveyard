# Painted art for Dream Graveyard

Every picture in the scene is a hand-painted image or frame sequence. Nothing is drawn in
code. Drop files here and they are picked up automatically (no code changes).

    src/assets/art/<name>/01.webp, 02.webp, 03.webp, ...   frame sequence (plays in number order)
    src/assets/art/<name>.webp                             a single still

Use transparent **WebP** (PNG also works). Keep all frames of one name on the **same canvas size**.
Style: the same healing, fairy-tale watercolor as `src/assets/scene-bg.png`.

## What to paint

| Name | Used for | Canvas | Plays | Notes |
|------|----------|--------|-------|-------|
| `ghost/` | The Guide Ghost, lantern pose (idle) | ~420 x 414 | loop, 10 fps | One frame (`01.png`). Other moods are stills named `ghost-wave`, `ghost-letter`, `ghost-flower`, `ghost-sleep`, `ghost-farewell`, `ghost-sad` (`ghost-shy` and `ghost-ponder` are spare). |
| `stone-1/` ... `stone-N/` | The marker for each saved entry | **640 x 480** (4:3) | loop 8 fps, or a single still | As many variants as you like, numbered from 1 without gaps. An entry always gets the same one. Paint the stone at the lower center. |
| `remember/` | Flowers blooming when an entry is remembered | **640 x 480** | once, 12 fps | Same canvas as the stones, so it lines up. Rests on the last frame. |
| `remember-idle/` | Flowers swaying afterwards | **640 x 480** | loop, 12 fps | Optional. Starts when `remember/` ends. |
| `rekindle/` | Lantern lighting and light spreading | **640 x 480** | once, 12 fps | Same canvas as the stones. Rests on the last frame. |
| `rekindle-idle/` | Lantern flicker afterwards | **640 x 480** | loop, 12 fps | Optional. Starts when `rekindle/` ends. |
| `moth/` | The farewell moth (flying away, and on the Release confirmation) | ~200 x 150 | loop, 14 fps | Wing flap only. The path across the sky is handled in code. |
| `icon-remember/` | Icon on the Remember card | 128 x 128 | loops while hovered or focused | First frame is the resting icon. |
| `icon-rekindle/` | Icon on the Rekindle card | 128 x 128 | same | |
| `icon-release/` | Icon on the Release card | 128 x 128 | same | |
| `send/` | The send button | 128 x 128 | loops while there is text | First frame is the resting state. Without art, a watercolor crescent moon stands in. |
| `willow/` | Willow leaves swaying | **1568 x 882** | loop, 8 fps | Full-stage. Paint only what moves. Same framing as the background. |
| `grass/` | Grass and flowers swaying | **1568 x 882** | loop, 8 fps | Full-stage, as above. |
| `ghost-drift/` | A ghost floating through the scene now and then | **1568 x 882** | once every 45-100 s, 12 fps | Full-stage, as above. |

## Behavior without art

- A missing name draws nothing, except these quiet placeholders so the app stays usable:
  a soft glow for stones and for the remember / rekindle states, a glowing dot for the moth,
  a watercolor crescent moon for the send button, and the Guide Ghost floating faintly across
  the sky for `ghost-drift`.
- The three ending cards simply show text when their icons are missing.
- With "reduce motion" on: loops show their first frame, one-shot sequences show their last frame,
  and `willow`, `grass`, `ghost-drift` and the farewell moth do not play.

## Tuning

Speeds and timing live next to where each name is used: `GuideGhost.tsx`, `GravePlot.tsx`,
`FarewellMoth.tsx`, `AmbientLayers.tsx`, `EntryModal.tsx`, `DreamRecorder.tsx`.
