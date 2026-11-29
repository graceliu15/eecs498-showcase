# Word Ladder Game

## 1. Problem

Word-game players who enjoy varied wordplay clues often have to choose between a conventional word ladder and a clue-based puzzle. They need a game that links each answer to the last while allowing clues based on definitions, rhymes, anagrams, letter changes, compounds, and other relationships. Players should be able to choose a puzzle, solve it one clue at a time, and optionally see how long they took. The first version should deliver that experience without requiring accounts, while leaving room for players to create and share puzzles later.

## 2. Technical Plan

The first version is a small React and TypeScript browser app built with Vite and Node 24. It reads creator-supplied puzzles from a structured file that is deployed with the app. The exact data contract is defined in `src/types/puzzle.ts`: each puzzle has a stable ID, title, start word, and one or more ordered clue-and-answer pairs; the catalog and each puzzle may contain any number of entries. Each clue describes a word relationship from the previous word to its intended answer; the first clue relates to the start word. Creators provide non-empty strings, unique IDs, at least one clue-answer pair per puzzle, and clue text that points clearly to its intended answer. The app trusts the supplied catalog and does not validate or review its data or judge whether clue relationships are meaningful.

Players choose from the complete puzzle list. Selecting a puzzle opens it, starts a fresh elapsed-time clock at `0:00`, and focuses the answer input. The answer input converts typed text to uppercase immediately, and submitted answers are compared to the stored answer after trimming surrounding whitespace and converting it to uppercase; internal spaces and punctuation must match exactly. The initial catalog uses English words. Players can retry as often as needed; a wrong answer shows “Not quite—try again,” clears the input, and leaves the current clue in place. Empty or whitespace-only submissions do not advance. Answers can be submitted with Enter or a button. A correct answer appears in uppercase in the ladder, replaces the current clue with the next clue, and returns focus to the answer input. The last correct answer ends the clock, adds the final answer before disabling answer entry, and moves focus to the completion heading. The solve time is floored to whole seconds and formatted as `m:ss` (zero-padded seconds) or `h:mm:ss` for runs of at least one hour; hours are not capped. The timer uses local wall-clock timestamps and is recomputed from the start timestamp on each update; time in background or device suspension counts, and device clock changes can affect the displayed duration. A timer control is available only during play and hides or shows the in-game clock without pausing it; it is visible by default and resets to visible for each run. Completion always shows the solve time. No run results are saved after the completion screen, and the first version has no accounts.

Returning to the puzzle list or reloading the page abandons the active run. Selecting a puzzle always starts a fresh run. Puzzle selection stays within the single page and does not create puzzle-specific browser history entries or direct puzzle URLs; browser Back may leave the app, while the in-app Puzzle List action returns to the picker. The completion screen offers replay and return-to-list actions; replay starts a fresh run with the timer visible and focuses the answer input. The picker shows every puzzle in source order as a button whose accessible name includes its title and start word, uses a vertically scrolling page for long lists, and shows an empty-state message if there are no puzzles. Only the current clue and solved words remain visible; earlier clues disappear after their answers are entered. The full ladder remains in the vertically scrolling page as it grows, with no fixed rung or word-length limit. The responsive play layout has a centered maximum width on desktop, uses one column below 40rem, wraps long words and clues, lets a long single-line answer input scroll horizontally, and gives answer controls the available width. The answer has a visible label and focus outline; the clue and feedback use polite status announcements, with the solved word and next clue announced together; repeated wrong-answer feedback is announced after each attempt. Timer visibility is a keyboard-operable button with the stable accessible name “Timer display” and an `aria-pressed` state, while its visible text says “Hide timer” or “Show timer.” Returning to the picker focuses its heading.

Puzzle loading sits behind a small asynchronous catalog boundary that returns a list of puzzles, so the play screen depends on puzzle data rather than where that data lives. The static implementation imports the bundled JSON and resolves immediately. While a catalog request is pending, the app shows “Loading puzzles…”; if the request fails, it shows “Unable to load puzzles” and a Retry button that calls the catalog again. If retry fails, the same error and retry action remain available. Retrying returns to the loading state and disables the button until the request settles. When loading completes, focus moves to the picker heading. An empty list shows “No puzzles available.” In the first version the catalog trusts that its entries are valid; the app does not validate the data, and malformed creator data is outside the supported input contract. Invalid JSON prevents the static build from completing, and syntactically valid data that violates the creator contract is unsupported. A future version can replace that source with a backend API and database when users need to create and share puzzles; the same loading and retry states handle a rejected API request. Profiles and competitive leaderboards would need accounts, server-checked answers, and server-managed or verified timing because browser-reported time can be altered. Since a static app sends its puzzle catalog to each browser, its answer keys can be inspected; this is acceptable for casual play but not for competitive scoring.

```text
Static puzzle catalog → puzzle list → selected puzzle → clue / answer retries
                                                        ↓ correct answer
                                              reveal next clue or finish
                                                        ↓
                                           elapsed time shown at completion
```

The app can be developed locally and published to GitHub Pages when it is ready to share. The initial deployment targets a project site under `/<repository>/`, with `main` as the publishing branch. In repository Settings → Pages, choose GitHub Actions as the publishing source. A GitHub Actions workflow installs Node 24 and dependencies, builds the app, and publishes Vite's `dist` output on pushes to `main`. Pull requests build but do not deploy; manual runs are available only on `main`. The workflow supplies the repository-name segment from `GITHUB_REPOSITORY` to Vite as the base path, grants the Pages deployment permissions, and uploads `dist` as a Pages artifact. It allows only one Pages deployment at a time and cancels an older deployment when a newer one starts. Players visit a link; the browser loads the app and catalog automatically. The README gives the project-site URL pattern and should be updated with the repository's actual URL after the first successful deployment. There is no runtime server or database to operate for the first version.

## 3. Alternatives

- **Generate puzzles automatically in the first release.** Deferred because the first catalog is supplied by a creator; automated generation is not needed to play those puzzles.
- **Accept multiple answers for a clue.** Rejected because each authored clue will have one intended answer, so answer checking and later comparisons stay predictable.
- **End a run on the first wrong guess.** Rejected because retries keep the game approachable; elapsed time already reflects how long the full solve took.
- **Offer one daily puzzle.** Deferred because the first release should let players choose any puzzle, without adding date and time-zone behavior before a daily format is needed.
- **Fix ladder length or require every answer to have the same number of letters.** Rejected because puzzle authors provide the sequence length and clue types can naturally produce words of different lengths.
- **Show every clue at the start.** Rejected because clues are intended to be revealed one at a time as the player solves the ladder.
- **Persist solve times or introduce profiles in the first release.** Deferred because the current need is to show a time at the end of a run; retaining results across sessions belongs with future profiles.
- **Use a database and backend from the start.** Deferred because the initial catalog is hand-written and read-only, and runs are not saved. A structured file is sufficient and can be migrated when shared puzzle creation or profiles require shared storage.
- **Validate or review catalog entries in the app.** Rejected because the creator-supplied catalog is assumed valid; the app reads entries as provided without checking their structure or clue quality.
- **Use browser-reported times for a competitive leaderboard.** Deferred because players can alter client-side timing; a future competitive version must have the server check answers and manage or verify elapsed time.

## 4. Detailed Implementation

### `package.json` (new)

- **What changes:** Define React, TypeScript, Vite, Node `>=24 <25`, and scripts for local development, type-checking, building the static app, and previewing a build. The production build runs TypeScript checking before Vite emits files.
- **Why:** Provides the smallest conventional toolchain for the browser app and produces static files that any static host can serve.

### `.nvmrc` (new)

- **What changes:** Set the local Node major version to 24.
- **Why:** Keeps local development and the GitHub Actions build on the same Node LTS line.

### `package-lock.json` (new)

- **What changes:** Record the resolved JavaScript dependency versions.
- **Why:** Keeps local installs and future build environments reproducible.

### `.gitignore` (new)

- **What changes:** Exclude installed dependencies and generated build output.
- **Why:** Keeps downloaded packages and deploy artifacts out of the source repository.

### `index.html` (new)

- **What changes:** Provide the browser document with `lang="en"`, page title, responsive viewport metadata, and mount point for the app.
- **Why:** It is the entry point served by static hosting.

### `vite.config.ts` (new)

- **What changes:** Configure Vite to build the React app, emit the static site into its standard `dist` output directory, and set the base path from the GitHub repository name for project-site deployments (`/<repository>/`); local development uses `/`.
- **Why:** Makes app assets resolve correctly under the repository URL path while retaining local development and a static build.

### `tsconfig.json` (new)

- **What changes:** Set TypeScript compiler options for the browser app and JSX.
- **Why:** Defines the type-checking and module behavior used by the app source.

### `src/main.tsx` (new)

- **What changes:** Import the global stylesheet and mount the React application into the document.
- **Why:** Connects the static page entry point to the game UI.

### `src/types/puzzle.ts` (new)

- **What changes:** Define the authoritative puzzle shape with exact fields: `id`, `title`, `startWord`, and `steps`; each step has `clue` and `answer` string fields. The creator contract requires non-empty strings after trimming, a unique lowercase kebab-case ID per puzzle, and at least one step, but the app does not validate these conditions. Puzzle text is authored without leading or trailing whitespace; duplicate titles are allowed.
- **Why:** Gives the catalog, game flow, and future backend source one shared data contract with no fixed step-count or catalog-size limit.

### `src/data/puzzles.json` (new)

- **What changes:** Store a top-level JSON array of three hand-written puzzles in the agreed format:
  - ID `night-shift`, title `Night Shift`, start `NIGHT`: “Rearrange NIGHT to form a word meaning an object or entity.” → `THING`; “Change G to K to make a word meaning to use your mind.” → `THINK`; “Complete the phrase ‘think ___’, meaning a group of experts.” → `TANK`.
  - ID `cold-to-gold`, title `Cold to Gold`, start `COLD`: “Change C to G to name a precious metal.” → `GOLD`; “Add E and rearrange to name a small place to stay.” → `LODGE`; “Remove D and rearrange to mean look at intently.” → `OGLE`.
  - ID `heart-and-hearth`, title `Heart and Hearth`, start `HEART`: “Rearrange HEART to name the planet we live on.” → `EARTH`; “Add H and rearrange to name the stone floor around a fireplace.” → `HEARTH`.
  Each puzzle uses `id`, `title`, `startWord`, and `steps` with `clue` and `answer`. The data follows the creator contract; the app does not validate it.
- **Why:** Supplies a usable first catalog while demonstrating that the UI follows the data-provided puzzle length.

### `src/data/puzzleCatalog.ts` (new)

- **What changes:** Import `src/data/puzzles.json`, cast the trusted data to `Puzzle[]` without runtime schema or semantic validation, and expose `getAllPuzzles(): Promise<Puzzle[]>` by resolving the bundled data immediately. Preserve source order. A future remote implementation may reject the promise for the UI to handle. `src/types/puzzle.ts` is the authoritative field definition.
- **Why:** Gives screens one asynchronous catalog contract that a future backend can implement without changing play behavior, while honoring the trusted-catalog assumption.

### `src/game/answer.ts` (new)

- **What changes:** Convert answer input to uppercase as the player types and show the input, start word, and solved words in uppercase. Preserve the caret and selection when case conversion changes the controlled input value, including paste. Compare the submitted text and stored answer after trimming surrounding whitespace and converting both to uppercase; internal spaces and punctuation remain significant.
- **Why:** Implements the requested uppercase interaction and single-answer check while tolerating accidental outer spaces.

### `src/game/timer.ts` (new)

- **What changes:** Store the local wall-clock start time when a puzzle opens and compute elapsed time from the current wall clock, rather than counting interval ticks. Update the display once per second and when a background tab becomes visible; this includes elapsed time while the page or device is suspended. Floor to whole seconds, format as `m:ss` below one hour and `h:mm:ss` from one hour onward without capping hours, and expose the final duration even when the in-game clock is hidden.
- **Why:** Makes the displayed duration represent time from opening to solving even when browser updates pause. Current run times are casual local feedback only; competitive timing belongs to a future server-authoritative version.

### `src/components/PuzzlePicker.tsx` (new)

- **What changes:** Show every available puzzle in catalog order as a button named with its title and start word, and allow the player to select it by stable ID. Use a vertically scrolling list for long catalogs and display an empty-state message if there are no puzzles.
- **Why:** Implements the first version's non-daily, player-selected puzzle list.

### `src/components/PuzzleTimer.tsx` (new)

- **What changes:** Display elapsed time and provide a visible/hidden toggle, with the display visible by default. Use a keyboard-operable button with accessible name “Timer display,” an `aria-pressed` state that reflects visibility, and visible text “Hide timer” or “Show timer.”
- **Why:** Adds the requested optional timer display while leaving timing under the game flow's control.

### `src/components/PuzzlePlay.tsx` (new)

- **What changes:** Show the start word, previously solved words, current clue, uppercase answer input, and retry feedback. Focus the answer input when a puzzle opens. Prevent empty or whitespace-only submissions. Submit with Enter or a button. A wrong answer displays “Not quite—try again,” clears the input, keeps the clue active, and leaves focus in the answer field; a correct answer adds the uppercase word, removes the solved clue, and reveals the next clue. Guard each submission so it advances at most one step. After the final pair, stop the timer, add the final answer, disable answer entry, and show the solve time, with actions to replay or return to the puzzle list. Returning to the list abandons the run; selecting a puzzle again starts fresh. Keep the answer control keyboard accessible, preserve caret and selection during case conversion and paste, move focus to the completion heading after the final answer, and announce the solved word and next clue together in a polite status region. Announce each retry in a polite status region. Returning to the picker focuses its heading.
- **Why:** Implements the sequential rung-solving loop for any number of authored steps and defines run behavior across retries, completion, and navigation.

### `src/App.tsx` (new)

- **What changes:** Load the trusted puzzle catalog and coordinate loading, error, puzzle-list, and active-play views. Show “Loading puzzles…” while `getAllPuzzles()` is pending; on rejection show “Unable to load puzzles” with a Retry button. Retry restarts the loading state and is disabled until the request settles; if retry fails, keep the error and retry action available and focus the error heading. Focus the picker heading after successful loading. The picker displays an empty-state message if the catalog has no entries. Opening a puzzle creates a fresh in-memory run; returning to the list discards it. Do not add catalog validation or persistent results; the completion state is rendered by `PuzzlePlay`.
- **Why:** Owns first-version navigation and ephemeral run state without adding accounts or checks excluded by the trusted-catalog assumption.

### `src/styles.css` (new)

- **What changes:** Style the puzzle list, ladder, clue, answer form, timer toggle, feedback, and completion state. Center content at a readable maximum width on desktop; use one column below 40rem, allow long words and clues to wrap, make a long answer input scroll horizontally, and make answer controls fill the available width. Provide visible focus outlines and distinguish feedback and disabled states without relying on color alone.
- **Why:** Provides a usable responsive browser interface without adding a separate component library.

### `README.md` (new)

- **What changes:** Document local setup on Node 24, the exact puzzle fields and creator contract, the three initial puzzles, the static build output, GitHub Pages settings, the `main` publishing branch and repository base path, and the fact that puzzle answers are visible in the browser catalog. Note that the source must be pushed to a GitHub repository for Pages to publish it, give the `https://<owner>.github.io/<repository>/` project-site URL pattern, and replace the URL placeholder with the actual deployed URL after the first successful deployment.
- **Why:** Makes the puzzle file maintainable and explains how to publish the app without a runtime server or database.

### `.github/workflows/deploy.yml` (new)

- **What changes:** On pushes to `main`, manual dispatch on `main`, and pull requests, set up Node from `.nvmrc`, install dependencies with `npm ci`, and build the app. Only pushes to `main` and manual runs on `main` upload `dist` as a Pages artifact and deploy it. Set the Vite base path to the repository-name segment of `GITHUB_REPOSITORY` and fail the deployment build if that variable is missing. Set the Pages source to GitHub Actions; grant deploy jobs `contents: read`, `pages: write`, and `id-token: write` permissions; use the Pages configure, upload, and deploy actions pinned to full commit SHAs; allow one deployment at a time and cancel stale deployments.
- **Why:** Automates publication of the static app without adding a runtime backend.
