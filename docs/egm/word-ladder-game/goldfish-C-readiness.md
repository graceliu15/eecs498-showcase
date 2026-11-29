NOT-READY

1. §2 says the app reads a catalog of reviewed puzzles, and §4 names `src/data/puzzles.json`, but neither specifies which puzzles to include or how many. What initial puzzle content should the catalog contain? (doc: §2, §4 `src/data/puzzles.json`)
2. §4 says the catalog validates required fields and unique IDs, but does not say what happens when a puzzle has malformed fields, an empty title or start word, or an empty clue or answer. Should any such puzzle invalidate the whole catalog or be skipped? (doc: §4 `src/data/puzzleCatalog.ts`)
3. §2 says wrong answers can be retried, and §4 calls for retry feedback, but neither defines what feedback appears or whether it clears after another attempt. What should the player see after an incorrect answer? (doc: §2, §4 `src/components/PuzzlePlay.tsx`)
4. §4 says a player can return to the puzzle list during play, but does not specify whether returning ends the run or whether selecting that puzzle again resumes or starts a new run. What should happen to the run and timer in that sequence? (doc: §4 `src/components/PuzzlePlay.tsx`, `src/App.tsx`)
5. §2 and §4 require displaying elapsed and solve time, but do not specify the time format or display precision. What format should the timer use? (doc: §2, §4 `src/game/timer.ts`, `src/components/PuzzleTimer.tsx`)
6. §4 names a responsive interface for desktop and narrow screens but does not define a visual layout or behavior for the ladder, clue, and answer form at narrow widths. What layout should the implementation target? (doc: §4 `src/styles.css`)
