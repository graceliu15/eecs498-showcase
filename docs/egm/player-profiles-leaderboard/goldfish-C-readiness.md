NOT-READY

1. What exact database routine contracts should the Edge Function call, including argument and result shapes and how atomic step advancement reports wrong, correct, and final answers? The migration section names the routines but does not define their signatures or behavior in enough detail to implement the function without guessing.

2. How should the browser obtain the “server timing anchor” from the run start, and what timestamp format and clock basis should it use? The migration and game-function sections specify server timestamps, but not the returned value’s representation or how it relates to the display timer.

3. What run expiry behavior should `submit` enforce? The migration says runs expire after 24 hours and are removed during game operations, while the game-function section says expired runs are removed; neither specifies whether an expired run gets a distinct error, is deleted before submit, or can still be finalized.

4. How are public leaderboard ranks computed when equal times straddle the tenth-place cutoff? The migration says tied times share a rank and to show the top ten, but does not say whether the view returns ten rows or every row whose rank is at most ten.

5. How does username uniqueness work during concurrent registration or edits, and what should the Auth trigger do when the submitted username is absent or invalid? The migration specifies a case-insensitive unique constraint and trigger, but not failure handling or how the client surfaces a collision.

6. Which existing app interaction details should remain unchanged as `Puzzle` becomes a summary and active run becomes server-fed? The referenced [`src/types/puzzle.ts`](/Users/graceliu/Documents/eecs498-aase/showcase/src/types/puzzle.ts) defines the current complete `Puzzle` with `steps`; [`src/App.tsx`](/Users/graceliu/Documents/eecs498-aase/showcase/src/App.tsx) stores that type as the selected puzzle. The design specifies replacement types, but does not define enough state/data handoff behavior to determine how the existing play lifecycle is adapted without guessing.
