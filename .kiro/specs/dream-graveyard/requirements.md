# Dream Graveyard — Requirements

## Product intent

Dream Graveyard is a private, single-scene watercolor web experience for Kiroween. A lantern-carrying ghost welcomes visitors into a moonlit graveyard where they can leave an unfinished wish, a regret, words left unsaid, or something they feel ready to let go of. A visitor chooses what their words mean. They might remember a person, rekindle a wish, or release the expectation that someone will return.

Writing something down is a complete visit. Remember, Rekindle, and Release are equally valid, optional choices. The experience follows the visitor’s pace.

## Terms

- **Entry** — the visitor’s own words, up to 280 characters. All entries use the same interaction regardless of subject.
- **Guide Ghost** — the small cream-white watercolor ghost who welcomes the visitor and stays with them. It has a rounded silhouette, two dark oval eyes, soft lavender shadows, and an amber lantern.
- **Entry spirit** — the quiet spirit of a piece of writing, awakened when its gravestone is opened. Its words, if any, refer to the writing itself. The Guide Ghost speaks any words of companionship.
- **Resting place** — one of eight predefined gravestone positions. A resting entry occupies one position, as does a remembered or rekindled entry.

## R1. Arrive

**User story.** As a visitor, I want to feel gently welcomed and immediately understand what I can leave here.

1. Present one illustrated scene in midnight blue, muted lavender, moss green, and amber. Use soft watercolor washes, a moonlit path, and space for the greeting and input.
2. On a first visit, an amber light approaches along the path. The Guide Ghost floats into view, tilts its head, and greets the visitor with “Welcome, dreamer. What have you left unfinished?”
3. Show the prompt “A wish, a regret, or something you’re ready to let go of…” Make the input available within four seconds of the scene first becoming visible. If all eight places are occupied, show the full-state explanation within that time instead.
4. On return, show saved gravestones and make them available immediately. With reduced motion enabled, show the final welcome state immediately.

## R2. Leave an entry

**User story.** As a visitor, I want to write something personal without explaining it or deciding what to do with it yet.

1. Accept one nonblank entry up to 280 characters. Indicate the limit during typing or pasting. Keep the draft open if it contains only whitespace.
2. A visitor may write about any person, wish, event, or feeling in their own words. Do not require a category, a name, a date, or a reason.
3. Submitting creates a gravestone in an available position, sets the entry to **Resting**, and saves it locally. The Guide Ghost acknowledges the entry with a short line such as “Your words can rest here.”
4. A visitor can leave immediately after writing. At eight occupied positions, explain that all places are in use before they begin writing. Existing entries remain accessible.

## R3. Revisit without pressure

**User story.** As a visitor, I want to sit with something I wrote, including a memory I may never act on.

1. Activating a gravestone by pointer or keyboard reveals its entry spirit and displays the visitor’s accepted text verbatim, visually distinct from any character dialogue.
2. Use short, predefined lines. The Guide Ghost can say “I can sit with you for a while.” Characters never speak on behalf of a real person named in an entry, infer what that person felt, or suggest reconciliation.
3. Offer **Remember**, **Rekindle**, and **Release**, each with a brief explanation of its effect. Also offer a visible close control. Closing or pressing Escape returns to the scene with the entry and its status intact.
4. Give Remember and Release the same visual weight as Rekindle. Revisits carry no deadline, reminders, or prompts to move on.

## R4. Choose what happens to the entry

| Choice | Immediate experience | On a later visit |
| --- | --- | --- |
| Remember | Small ivory flowers bloom beside the gravestone. | The words and flowers remain. |
| Rekindle | An amber lantern lights beside the gravestone. | The words and lantern remain. |
| Release | Explain that the words will be removed from this browser. The visitor can go back or confirm. On confirmation, a paper moth lifts from the stone and flies away. The Guide Ghost stays and offers a short farewell. | The entry is absent and its place is available again. |

1. A visitor can revisit a Remembered or Rekindled entry and make a different choice. Show the visual for the current choice. Repeating a choice must not duplicate a gravestone or decoration.
2. Release acts on the written entry. The copy must allow that a visitor may still care about or remember the person involved. Suggested confirmation copy: “Let these words go? This will remove them from this browser.” Buttons: “Go back” and “Let them go.”
3. On confirmed Release, remove the stored text and free the position even if the page reloads during the farewell. Play the animation once when possible. Reduced motion shows the final state and farewell immediately.

## R5. Local persistence and privacy

1. Keep entries in the current browser using localStorage. Persist the text, current status, and assigned position of each retained entry. Restore flowers and lanterns from the status after a refresh.
2. Before the first submission, tell the visitor “Your words stay in this browser.” Keep entry text out of URLs, logs, analytics, and network requests.
3. If storage becomes unavailable, preserve the current scene in memory and explain that changes may last only for this visit. If saved data cannot be read on startup, open an empty scene with a gentle notice.

## R6. Access and delivery

1. The eight positions must remain distinct and reachable on desktop and mobile. The visitor can write, open a gravestone, choose an action, confirm or cancel Release, and close the entry using the keyboard alone. Use visible focus and accessible names.
2. After closing an entry, return focus to its gravestone. After Release, move focus to the entry control. With reduced motion enabled, skip entrance, idle, awakening, and action animations while preserving all text, choices, and final visuals.
3. Deliver a static React, TypeScript, and Vite application. Use CSS for animation and predefined dialogue stored with the app. The six-hour P0 uses a single scene, local browser storage, and bundled art assets. Authentication, a backend, AI inference, and Kiro Crew integration are outside this release.

## Acceptance walkthrough

- Write “Learn piano.” Choose Rekindle. Reload and reopen the lit gravestone. The original words are still there.
- Write “I miss our Sunday calls.” Open and close it without choosing. Revisit and choose Remember. Ivory flowers appear, and the words remain accessible after refresh.
- Write “Waiting for a message that may never come.” Open Release, then go back. The entry stays. Confirm Release on a second attempt and immediately refresh. The words are gone and the freed position accepts another entry.
- Repeat the primary flow with a keyboard and reduced motion. The welcome, reveal, and farewell remain understandable at every step.
