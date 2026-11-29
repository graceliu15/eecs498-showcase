# Critique: Word Ladder Game

The design leaves several behaviors undefined, and its data contract does not match all of its stated guarantees. The implementation files named in the document are absent from the checkout, so the proposed implementation cannot be checked against the plan.

## Data contract and puzzle content

- **“Non-empty string” is underspecified.** The creator contract variously says fields must be non-empty and non-empty after trimming, while answer checking explicitly trims answers. It is unclear whether whitespace-only strings are invalid, whether leading or trailing whitespace in any field is allowed, and whether answers are normalized when loaded or only when submitted.
- **The plan says it trusts data but also claims the sample data follows the contract.** With no validation, the app cannot enforce the contract. The document does not say how violations such as a missing field, an empty `steps` array, duplicate IDs, or a non-array JSON root behave at runtime.
- **The “unique lowercase kebab-case ID” rule appears only in the type-file description.** The catalog contract elsewhere requires unique IDs but does not repeat the format. The picker and selection flow depend on IDs, yet the design does not say whether selection uses IDs or object references, or what duplicate IDs would do.
- **Some puzzle clues are not precise enough to support the single-answer policy.** For example, “a word meaning to use your mind” can describe several words; “a phrase for a group of experts” does not establish why `TANK` is the intended answer without the preceding `THINK`; and “look at intently” may not uniquely suggest `OGLE`. The design explicitly declines to judge clue quality, but does not provide an authoring convention or review process that makes one-answer checking fair.
- **The contract does not define what constitutes a valid word or relationship.** It permits arbitrary strings, lengths, punctuation, spaces, and scripts while describing a word game. This makes the stated casing and exact-match behavior potentially surprising: an authored lowercase answer is displayed uppercase, and punctuation or internal spacing must match exactly.
- **The exact field names and JSON shape are repeated in several sections.** They could drift independently. The design does not state which definition is authoritative if the type, catalog description, README, and sample file disagree.
- **There is no stated limit on catalog size, puzzle length, clue length, or answer length.** “Any number” is a promise with practical consequences for rendering and memory, while only the picker’s vertical scrolling is specified.

## Game flow and state

- **The timer’s start instant is unclear.** “When a puzzle opens” could mean when the player selects it, when the play view renders, or when the first clue and input are ready. These differ if rendering or loading is delayed.
- **The timer’s pause and visibility behavior is only partly defined.** The document says hiding it does not pause time, but does not specify whether it can be hidden after completion, whether its state survives replay, or whether it remains available during loading and errors.
- **Timer rounding at display boundaries is not fully specified.** The document says to floor elapsed time to whole seconds, but does not clarify whether the display updates immediately at run start or only on the next tick, or what happens if a run lasts long enough for hours to exceed two digits.
- **“Time continues while the tab is in the background” depends on implementation details.** The plan calls for a monotonic clock, but does not define how the display catches up after throttled background updates, or how it handles a system sleep or a browser that suspends the page.
- **The submission guard is not defined enough to implement reliably.** “Guard each submission so it advances at most one step” does not say whether the guard is needed for rapid double clicks, Enter plus button events, or queued state updates, nor what users should observe when a duplicate submission is blocked.
- **Input normalization is inconsistent in its description.** Typed input is uppercased immediately, submitted input is trimmed and uppercased, and the stored answer is trimmed and uppercased for comparison. The design does not say whether the visible input is trimmed on submission, or whether pasted text containing newlines or unusual Unicode case mappings is supported.
- **Wrong-answer behavior does not specify whether prior feedback is cleared while the player edits the next attempt.** “Feedback is announced after every attempt” also leaves unclear whether the same repeated message is reliably announced by assistive technology.
- **The input’s initial value and selection behavior are omitted.** Caret preservation is required during case conversion, but behavior for selecting text, pasting, mobile keyboards, or composing text with an input method is not addressed.
- **The completion transition is underspecified.** The document says the final answer appears, answer entry is disabled, the clock ends, and focus moves to a heading. It does not say whether the final clue remains visible, whether the final answer is added to the ladder before focus moves, or what happens if the user activates replay or list navigation immediately.
- **Replay focus is specified, but replay’s timer visibility state is not explicit in the implementation section.** Earlier prose says visibility resets to visible for each run; that rule should be tied to replay as well as puzzle selection.
- **The picker’s focus behavior is incomplete.** Returning to the picker focuses its heading, but the design does not say where focus goes after loading finishes, after a failed request is retried, or after the user selects a puzzle.
- **The design does not define behavior if the catalog changes between loads or if a selected puzzle is no longer present.** This may matter once the source is replaced by an API, a migration the document explicitly anticipates.

## Accessibility and presentation

- **The accessible name for the timer toggle may be confusing.** The stable accessible name is “Timer display,” while visible text alternates between “Hide timer” and “Show timer.” The design does not explain how the changing action is conveyed to screen-reader users, or whether `aria-pressed` describes the current visibility state consistently.
- **The live-region behavior is not defined.** “Announce clue and feedback updates” does not specify which elements use live regions, their politeness, or how to avoid duplicate or excessively verbose announcements when both the solved word and clue change.
- **A current clue that replaces the previous clue may not be announced reliably if it is not in a live region.** The document promises announcement but does not describe the mechanism or the content that gets announced.
- **The responsive design requirements are too broad to verify.** A one-column layout below `40rem` and wrapping long text do not specify minimum input/button sizes, spacing, zoom behavior, or how the layout handles extremely long unbroken strings.
- **No visual state requirements are given for focus, disabled controls, errors, or feedback.** Keyboard operability is named, but visible focus indication and distinguishable status presentation are not.
- **The picker’s “button” semantics do not specify how titles and duplicate titles are distinguished to assistive technology.** Duplicate titles are explicitly allowed, so accessible names based only on title could be ambiguous.
- **No document language, color contrast, or reduced-motion behavior is specified.** The design may not need animation, but these are still relevant interface requirements that are not addressed.

## Loading, failure, and navigation

- **The error state only covers catalog request rejection.** It does not cover a valid JSON file with an invalid shape, missing fields, or runtime rendering failures; the plan says malformed creator data is unsupported but also does not validate it.
- **The Retry button’s behavior is not fully specified.** The document does not say whether it returns to a loading state, whether repeated retries are disabled or deduplicated, or what happens if the retry fails again.
- **The static catalog’s “request” and failure behavior are unclear.** If it is imported as a bundled JSON file, the catalog function may not fail at runtime in the same way a network request can. The design says failures should reject the promise but does not identify which failures are possible for the initial implementation.
- **The navigation model intentionally avoids puzzle URLs and history entries, but does not say how users recover an active run after accidental refresh or tab closure.** It does state that the run is abandoned, so this is a deliberate loss, but there is no confirmation or recovery behavior.
- **The browser Back behavior is stated only as “may leave the app.”** The expected behavior when Back is pressed during an active run, and whether any confirmation should prevent accidental abandonment, are not considered.
- **No handling is described for a catalog with one puzzle, or for a puzzle whose title is empty or visually indistinguishable from another.** The contract nominally disallows empty titles, but the app does not validate them.

## Deployment and maintenance

- **The GitHub Actions workflow is not pinned to action versions or SHAs.** The document says to use the Pages actions but omits versions, leaving an implementation decision with security and reproducibility consequences.
- **The Pages workflow assumptions are incomplete.** It assumes `main` exists and that Pages is configured for Actions, but does not describe what the workflow reports when repository settings, permissions, or deployment configuration are wrong.
- **The base-path rule is not fully defined for repository names with unusual characters or for a user/organization site.** It targets a project site, but does not state whether the configuration intentionally excludes user-site repositories.
- **“Cancels an older deployment when a newer one starts” needs precise concurrency semantics.** The document does not say whether canceling an in-progress deployment can leave a partially published site or how the latest run is guaranteed to publish.
- **No Node.js version is specified.** The dependency lockfile alone does not make builds reproducible across Node versions.
- **The document does not specify whether TypeScript type checking is part of the build.** A Vite production build may transpile TypeScript without type-checking, so “compiler options” does not establish that type errors fail CI.
- **The README is asked to contain a placeholder URL and also be updated with the actual URL.** The sequence and ownership of that update are unclear, and the placeholder could ship.
- **The deployment workflow builds on pushes to `main` but does not deploy pull requests.** No preview or pre-merge validation behavior is specified, so malformed deployment configuration may only be discovered after merge.
- **The design says invalid JSON prevents the static build but does not explain whether the JSON is imported directly or fetched at runtime.** That distinction changes build failure behavior, asset paths, and what the catalog boundary must handle.

## Missing implementation detail

The plan names files and responsibilities but omits enough detail to create a consistent implementation without making additional decisions:

- The React component/state ownership boundaries are not fully defined. The app owns navigation and the run is described as ephemeral, but no state shape or transition model is given.
- No acceptance criteria or examples cover each transition: loading, retry, empty catalog, selecting, wrong answer, correct answer, final answer, replay, and abandoning a run.
- No test strategy is specified. In particular, answer normalization, timing/format boundaries, rapid duplicate submissions, accessibility announcements, and project-site asset paths are easy to get wrong.
- The document says the first version has no accounts and stores no results, but does not state whether any browser-local persistence, analytics, or telemetry is permitted.
- It does not define supported browsers or minimum accessibility expectations, despite specifying keyboard and responsive behavior.
- The design explicitly defers validation, but does not identify a lightweight authoring check or build-time validation as a way to catch malformed bundled data before it reaches players.

These gaps prevent a fresh implementer from knowing which runtime failures, interaction details, and deployment behaviors are intentional versus accidental.
