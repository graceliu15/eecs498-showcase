## Critical gaps

1. **The puzzle data contract is too vague to implement reliably.** The document names `id`, `title`, `startWord`, and clue/answer pairs, but does not specify the exact JSON shape, field names, types, or whether values may be empty. It also does not say whether IDs must be unique, whether titles may repeat, or whether the catalog may be empty. “Agreed format” in the implementation section refers to an agreement the document never records.

2. **The flow for zero-step puzzles is undefined.** A puzzle may have “any number” of clue-and-answer pairs, which includes zero. The document does not say whether such a puzzle is invalid, immediately complete, or handled some other way. The same issue applies to an empty catalog: the picker is supposed to show every puzzle, but no empty-state behavior is specified.

3. **The “trusted catalog” assumption conflicts with predictable app behavior.** The app explicitly will not check catalog structure, while the document allows unrestricted puzzle and pair counts and does not define required fields or nonempty values. A typo, duplicate ID, missing answer, or malformed entry could break rendering or game flow. The document should either define a creator workflow that prevents these errors or specify graceful handling. Calling the catalog trusted does not explain what happens when it is wrong.

4. **Puzzle authors have no defined clue or answer conventions.** The document does not specify whether answers may contain spaces, punctuation, hyphens, or non-English letters, or how capitalization and whitespace are handled in authored data. Runtime input is uppercased and trimmed, but stored answers are only described as trimmed and uppercased for comparison. The rendered solved word is uppercase, but normalization of the start word and clue text is not specified.

5. **Answer comparison behavior is underspecified.** Trimming outer whitespace and uppercasing handles only a narrow set of input differences. The document does not specify handling of internal repeated spaces, Unicode case conversion, diacritics, or punctuation. It also does not say whether an answer containing only whitespace is rejected before comparison beyond the implementation note’s “prevent empty or whitespace-only submissions.” A fresh implementer must guess the intended equivalence rules.

6. **The game state and clue progression rules are incomplete.** It is clear that a correct answer reveals the next clue, but not whether the current clue disappears, remains visible, or is added to a solved-history view. The play screen says it shows the start word and previously solved words, but does not say whether clues are retained alongside those words. The data stores a sequence, but the display and state model are not fully defined.

7. **Completion behavior depends on missing assumptions.** The document says the final correct answer ends the clock and shows solve time, but does not specify what happens if the puzzle has no pairs, the timer has not rendered its first tick, or the user submits twice rapidly at the final step. It also does not define whether completion locks the answer controls or how repeated submission is prevented.

8. **Timer precision and display rules are incomplete.** “Update once per second” and “format as minutes and seconds with hours for runs over an hour” do not specify rounding or truncation, whether the display starts at `0:00`, or exact formatting such as `1:00:00` versus `60:00`. The timer uses a monotonic clock, but the document does not say how the UI catches up after background throttling or whether the displayed value is derived from the current clock on each render. “Completion always shows the solve time” is clear about visibility, but not about formatting or precision.

9. **The browser navigation model is not defined.** Returning to the list or reloading abandons a run, but behavior for browser Back/Forward, closing a tab, or opening a puzzle URL directly is not described. The app is a single-page React app and will be hosted under a project path, but no route or URL behavior is specified. A user may reasonably expect Back to return to the list, but that is not stated.

10. **Accessibility requirements are too general to implement or verify.** “Accessible labels,” “keyboard interaction,” and “feedback is announced” do not state which elements need names, how clue changes are announced, whether retry feedback should be announced on every attempt, or how focus behaves after a wrong answer. The document says to restore focus after a correct answer but does not say where focus goes after the final answer or when returning to the picker. It does not specify timer-toggle state semantics for assistive technology.

11. **The requested sample puzzles are not actually specified.** The implementation calls for three hand-written puzzles, including `NIGHT → THING → THINK → TANK` and two additional puzzles, but provides no clues for the example and no content for the other two. A fresh implementer cannot create those exact examples from this document. The sequence also does not establish whether every arrow corresponds to one clue-answer pair or whether `NIGHT` is the start word and the remaining words are answers.

12. **The deployment instructions leave important workflow details open.** The document says the workflow triggers on pushes to the default branch and supplies the repository name as Vite’s base path, but does not say how the workflow determines the default branch, what permissions or Pages deployment mechanism it uses, or how GitHub Pages is configured. It does not describe behavior for a repository deployed as a user or organization site, where the base path convention differs from a project site. The implementation section says “when changes reach the default branch,” but does not define what happens for pull requests or manual deployments.

13. **The “catalog boundary” is only a stated intention.** The document says a future backend can replace the static source without changing play behavior, but does not define the interface the catalog exposes, whether loading is synchronous or asynchronous, or how loading and failure states are represented. This makes the claimed swapability difficult to assess and leaves the UI’s behavior on a failed future API request unspecified.

14. **No error behavior is specified.** There is no defined user-facing behavior if the catalog import fails, the selected puzzle cannot be found, or an entry is malformed. The document says the app trusts the catalog, but that is an assumption about authoring, not a description of what the app does when something fails.

15. **The phrase “complete puzzle list” is ambiguous as the catalog grows.** The picker shows every puzzle, with no ordering, grouping, search, or long-list behavior specified. That may be acceptable for three puzzles, but the document says the catalog may contain any number and does not set a practical scope or define how the picker remains usable.

16. **Responsive behavior is only partially described.** The document specifies one column on narrow screens, wrapped ladder words, and full-width answer controls, but gives no breakpoint, behavior for long clues or long words, or layout expectations on wider screens. “Available width” is not enough to resolve overflow or readability.

17. **No scope boundary is given for the “two additional puzzles.”** The spec says the initial catalog has three puzzles, yet elsewhere allows any number. It does not clarify whether exactly three are required for the first build or whether that count is only an example. The contents and acceptance criteria for those additional puzzles are absent.

18. **The alternatives do not resolve important product choices.** Rejecting multiple answers assumes each clue has one intended answer, but does not say whether answer matching is exact after normalization or whether variants such as singular/plural forms should be authored as distinct accepted answers. Rejecting automatic generation does not address how clue quality or answer correctness is checked before deployment.

## Faulty or unsupported assumptions

- The design assumes that a static catalog can be safely trusted despite explicitly omitting structural validation and failing to define a creator-side validation process.
- It assumes a future backend can be substituted behind a “small catalog boundary,” but never defines that boundary’s contract or asynchronous behavior.
- It assumes client-side answer keys being inspectable is acceptable for casual play, but does not discuss whether merely exposing the answers undermines the intended puzzle experience for users who inspect the bundled data.
- It assumes “any number” of steps and puzzles can be supported without identifying limits or defining behavior for unusually large entries.
- It assumes uppercasing and trimming are sufficient to make answer checking predictable, even though the allowed character set and normalization rules are unspecified.
- It assumes the GitHub Pages workflow can infer and correctly use the repository name for all deployment cases, although the design only describes a project-site path.
- It assumes the initial puzzle examples can be written consistently from a word sequence alone, despite not supplying the actual clues or exact puzzle records.

## Missing considerations

- Define a canonical puzzle schema with required fields, allowed values, and uniqueness requirements.
- Decide whether empty catalogs and zero-step puzzles are allowed, and specify their UI behavior.
- Specify exact answer normalization and supported character conventions.
- Define clue history, solved-word display, and focus behavior for wrong answers, correct answers, completion, and navigation.
- Specify URL and browser history behavior.
- Define timer format, precision, and background-tab update behavior.
- Provide complete initial puzzle content and clarify whether the required catalog size is exactly three.
- Specify loading and failure states for the catalog boundary, even if the initial implementation uses a bundled file.
- Define deployment behavior for project sites versus user or organization sites and state how Pages is configured.
- Set behavior for long lists, long clues, long words, and large puzzles.
- State how puzzle authors can catch malformed data or incorrect answer sequences before publishing.

The design document references only files marked as new; it does not identify existing project files whose contents could resolve these gaps.
