# Critique: `word-ladder-game.md`

## The game’s central rule is underspecified

The document describes a sequence of clues and answers, but never defines what makes it a *word ladder*. It does not say whether each answer must relate to the previous word, what relationships count, or how the start word participates in the first clue. “Authors are responsible for ensuring … the word relationships make sense” pushes the game’s core rule into an informal authoring expectation. A fresh implementer cannot tell what to display, what to validate, or how to judge whether a puzzle belongs in the catalog.

“Each clue has one intended answer” also does not establish that the answer is fair or uniquely inferable from the clue. The document rejects multiple accepted answers, but does not explain how authors resolve spelling variants, inflections, synonyms, alternate names, or other plausible responses. That leaves the answer-checking behavior predictable only for the easiest cases.

## Catalog validation is too vague

The implementation section says the catalog validates “required fields,” but does not define the schema beyond a few fields. It omits types, constraints, and the behavior for malformed values. For example:

- Are IDs, titles, words, and clues required to be strings? Can they be blank or whitespace-only?
- Are answers allowed to contain spaces, punctuation, or multiple words?
- Can a start word be the same as an answer? Can a puzzle repeat an answer?
- Must there be at least one puzzle in the catalog?
- What happens when the file is valid JSON but has the wrong top-level shape?
- What happens when an individual puzzle is invalid: reject the whole catalog, skip that puzzle, or show a per-puzzle error?
- Does validation check that a clue-answer pair is structurally complete, or only that fields exist?
- Is ID uniqueness case-sensitive? Are duplicate titles allowed?

The document says the catalog may contain “any number of pairs,” while also requiring at least one. That wording should distinguish the number of pairs *per puzzle* from the number of puzzles in the catalog.

There are no existing referenced source files to establish conventions or settle these questions. The detailed implementation lists only files to be created.

## Answer matching has unresolved edge cases

“Trim surrounding whitespace and compare without case sensitivity” does not specify how comparison handles Unicode, locale-sensitive case folding, internal whitespace, punctuation, diacritics, or Unicode normalization. It also does not say what happens when the submitted answer is empty after trimming. A direct implementation could produce inconsistent behavior across browsers or accept surprising inputs.

The document should say whether comparison is exact after the stated normalization, and whether answers are constrained to a format that makes that rule reliable. It also needs to specify whether an answer is submitted by Enter, a button, or either, and what happens to the input and feedback after a wrong guess or a correct one.

## Run and navigation behavior is incomplete

The play flow does not define what happens when a player returns to the puzzle list during a run. Does the run end, pause, or remain available? If the player selects the same puzzle again, does that start a fresh run? What happens if they switch puzzles while a clue is active? The document says run state is in memory, but does not define its lifecycle.

Likewise, it does not specify what happens on browser refresh, tab closure, or browser back navigation during a run. The app has no persistence, so a run may be lost; that may be acceptable, but it should be stated as behavior rather than left to incidental React state.

The completion state is rendered by `PuzzlePlay`, but the document does not define whether the player can replay from there, return to the list, or accidentally submit again. It says there is a way to return to the list, but not whether that control appears during play, at completion, or both.

## Timer behavior needs precise rules

The timer section says to use a monotonic browser clock and stop on the final correct answer. It does not define:

- Whether timing starts when a puzzle is selected, when the first clue is rendered, or when the player first interacts.
- How elapsed time is rounded or formatted, and whether hours are supported.
- Whether the displayed clock updates continuously and at what cadence.
- Whether time spent with the page backgrounded or the device asleep counts.
- Whether a run can be paused or reset.
- Whether a correct answer and timer stop are handled atomically, avoiding a displayed time that continues to tick on the completion screen.

“Timer visibility” is described as in-memory run state, but it is unclear whether hiding it is possible during play only, whether the preference resets on each puzzle, and whether the final solve time is hidden too. The player should still see the total time at completion according to the problem statement, but the timer toggle’s scope is not explicit.

## Error handling is only specified for catalog loading

The app promises a clear catalog-loading error if data is invalid or unavailable. It does not describe what the player sees if the catalog is empty, if a selected ID is missing, or if a puzzle becomes invalid after selection. It also does not specify whether an invalid catalog blocks all play or whether valid puzzles remain usable.

The static-file approach has no runtime backend, but the document does not explain how loading errors can occur in the deployed build or how the UI should recover. The error state needs an actionable outcome, such as retrying or returning to a usable view.

## Accessibility and interaction requirements are absent

The interface is described as responsive, but there are no requirements for keyboard access, focus movement, screen-reader labels, or announcing correct and incorrect feedback. Sequential clue reveal and ladder updates can be difficult to follow with assistive technology unless changes are communicated. The timer toggle and answer form also need accessible names and states.

“Responsive” does not define any behavior at narrow widths, zoom, or larger text sizes. The implementation section names styling areas but gives no acceptance criteria for usable layouts.

## Puzzle authoring and release quality are not addressed

The document says the catalog is reviewed and hand-written, but does not say what review means or how a puzzle is checked before release. There is no authoring guidance for clue quality, answer ambiguity, word relationship consistency, or accidental answer exposure in clues. The planned README is not a substitute for a defined catalog contract and validation behavior.

The document also omits any acceptance criteria or example puzzle. A fresh implementer cannot determine whether the ladder should display the start word and solved answers as a connected sequence, how the current rung is represented, or what a successful completion screen must contain beyond elapsed time.

## Deployment and verification are underspecified

The plan says the app can be published to “any static web host,” but does not address base paths, asset URLs, cache behavior, or whether the host serves the app correctly from a subdirectory. These details can make a Vite build fail after deployment even if it works locally.

No verification approach is specified. The plan does not say how to check malformed catalog data, answer normalization, retries, puzzle switching, timer completion, or the production build. Without those criteria, the implementation can appear complete while violating the intended flow.

## Deferred features create unclear boundaries

The document mentions future puzzle creation, sharing, profiles, leaderboards, and a backend migration, but does not define which parts of the initial data contract are intended to remain stable. “A future version can replace that source with a backend API and database” is not enough to establish the catalog interface’s responsibilities, error model, or loading behavior.

The leaderboard note correctly identifies that answers in a static catalog are inspectable, but does not distinguish answer secrecy from score trust: client-side timing can also be altered. It says future score validation would be server-side, without specifying what data a run would submit or what would count as a valid result. That is acceptable as a deferral, but the current document should avoid implying that server-side answer checking alone would make competitive results trustworthy.
