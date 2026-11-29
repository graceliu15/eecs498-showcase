## Critical gaps

- **The asynchronous catalog contract has no failure or loading behavior.** The document says the app loads puzzles asynchronously, but defines only the empty-catalog state. It does not say what players see while loading or if loading fails. The static JSON source may make those cases uncommon, but the stated boundary is intended to support a future API, where both are normal states. No referenced implementation files exist to resolve this.

- **The creator contract is underspecified for values the UI displays.** It requires non-empty strings, but does not say whether whitespace-only values count as non-empty, whether leading or trailing whitespace is allowed in titles, clues, or words, or whether `startWord` must be uppercase. The UI promises uppercase input and solved words, but does not specify how it displays the start word or how it handles catalog values that contain surrounding whitespace.

- **“Any number” of puzzles and steps conflicts with the promised presentation.** The document permits catalogs and puzzles of any size, but provides no behavior for very large catalogs or ladders. It does not address list navigation, search, scrolling, or whether the entire solved ladder remains visible on a small screen. “Any number” is not a practical UI constraint.

- **The focus and announcement requirements are not concrete enough to implement consistently.** The document says to expose timer visibility as a button state and announce clue and feedback updates, but does not specify the accessible state (for example, pressed versus expanded), the live-region behavior, or how repeated identical wrong-answer feedback is announced. It also omits focus behavior when starting a puzzle and when choosing replay, despite defining focus behavior for other transitions.

- **The answer field’s text transformation can disrupt editing.** Uppercasing as the player types is specified, but cursor position, selection, paste, and composition input behavior are not. A naïve controlled input can move the caret or interfere with input methods. The document also does not say whether answers are limited to English letters, even though clues and examples assume English wordplay.

- **Catalog ordering is left implicit.** The picker shows every puzzle but the contract does not say whether it uses source order or another order. Source order is a reasonable choice, but a future API could return entries in a different order and change the picker unexpectedly.

- **No behavior is specified for puzzle titles that collide or for unusual IDs.** IDs must be unique, but their format and allowed characters are unspecified. The current UI does not need IDs in URLs, yet stable IDs are part of the contract and future persistence/API use is cited as a reason for them.

## Faulty or fragile assumptions

- **“The app trusts the supplied catalog” makes a malformed bundled file an uncontrolled runtime failure.** The document explicitly excludes malformed data from the supported contract, but does not state what happens if the JSON cannot be imported or has a shape error. This is a meaningful implementation gap even for creator-maintained static data: a typo can prevent the app from loading or crash the play flow. The design should either define a build-time check or describe the failure state.

- **The future API boundary is described as a drop-in source replacement without specifying the contract’s operational behavior.** Returning `Promise<Puzzle[]>` alone does not settle loading, failure, caching, cancellation, or stale response behavior. Those details may be deferred, but then the claim that the source can be replaced “without changing play behavior” is stronger than the design supports.

- **GitHub Pages deployment is treated as fully specified when key workflow and hosting details are absent.** The document names a workflow path, trigger, branch, base path, artifact, and deployment target, but does not specify Pages permissions, action versions, concurrency, or the required repository Pages configuration. The exact environment variable passed to Vite and the behavior when it is missing are also undefined. Those omissions can make a workflow fail or produce incorrect asset paths.

- **“Players visit a link” does not identify how the deployed link is surfaced.** The design says the project site is deployed under a repository path but does not specify the URL, how users find it, or whether the repository is assumed public. The README is expected to document publishing, yet the document does not say whether the link is included there.

- **The one-answer policy assumes authors can write an unambiguous clue for exactly one answer.** This is a stated product choice, but there is no content rule for alternate spellings, inflections, punctuation, or equally valid answers. Case and outer whitespace are normalized, while internal punctuation and spaces must match exactly; that means a clue with a plausible alternate spelling can be impossible to answer correctly. The author is responsible for clue quality, but the design does not mention this concrete consequence.

## Unaddressed edge cases

- What happens if the catalog has no entries beyond displaying the empty state: can the player recover or retry loading?
- What happens if an entry has zero steps? The contract excludes it, but no failure behavior is defined.
- What happens if the answer input is submitted twice rapidly, or Enter and the button are activated together? The design does not state whether a rung can advance more than once or how submission is guarded.
- What happens if a player returns to the picker during a pending catalog load, or if the source later becomes a slow API? Cancellation and stale results are unspecified.
- What happens to timer display and state when the browser sleeps, the device suspends, or the tab is restored after a long period? “Monotonic clock” and “background time counts” do not define the expected behavior across suspension.
- What happens at the display boundary near one hour, and whether rounding/flooring is applied before or after formatting? Flooring is stated, but the exact computation point is not.
- What happens if a very long clue or answer is pasted into the input? Wrapping is specified for long words and clues, but the input itself has no overflow or length behavior.
- What happens when a puzzle is selected while another run is active, beyond starting a fresh run? The old run is implicitly discarded, but there is no confirmation or other explicit transition behavior.
- What happens when the user navigates away using browser Back and then returns with Forward? The document says Back may leave the app and in-app navigation does not create puzzle history, but does not define browser restoration behavior.
- What happens if the browser disables JavaScript or fails to load the app bundle? No fallback or error state is described.

## Missing implementation decisions

- No referenced files are present to establish conventions or resolve these ambiguities; the detailed implementation section only describes planned new files.
- The document does not define app-level error presentation, loading presentation, or error recovery for catalog loading.
- It does not specify exact accessible names, semantics, or live-region roles for the input, clue, timer toggle, feedback, and completion heading.
- It does not define whether the timer toggle label changes with its state, whether the hidden timer is removed from the accessibility tree, or how its state is conveyed.
- It does not specify whether the picker’s list uses native links, buttons, or another keyboard interaction pattern.
- It does not explain how a future backend would authenticate or authorize puzzle access; that omission is acceptable for the static version, but weakens the stated migration story.
- It does not address whether static catalog answers are present in the shipped JavaScript bundle as well as the JSON file. The document acknowledges answers can be inspected, but the exact exposure is broader than the phrase “catalog” suggests.
- The deployment plan does not define how contributors can preview a built app under the repository base path before publishing, so local-root success alone may not catch broken project-site asset URLs.
