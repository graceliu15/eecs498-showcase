NOT-READY

1. How should the Edge Function obtain a trustworthy guest IP for the start-rate limit? The migration requires limits keyed by guest IP, and `game/index.ts` must enforce the throttle, but the doc does not identify a trusted IP source or say how to handle missing or untrusted forwarded-IP headers. (Migration; `supabase/functions/game/index.ts`)

2. Does “top ten per puzzle” mean ten rows or the top ten rank positions, which may include more than ten rows when times tie? The doc requires tied times to share a rank but does not define how ties at the cutoff affect the result count. (Migration; `src/data/profileApi.ts`; `src/components/LeaderboardPage.tsx`)
