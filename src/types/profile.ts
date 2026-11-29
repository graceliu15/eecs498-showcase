export interface PlayerProfile {
  userId: string;
  username: string;
}

export interface PersonalBest {
  puzzleId: string;
  durationMs: number;
  completedAt: string;
}

export interface LeaderboardPuzzleOption {
  id: string;
  seriesId: string;
  version: number;
  title: string;
  displayOrder: number;
  stepCount: number;
  state: 'published' | 'retired';
}

export interface LeaderboardEntry {
  rank: number;
  username: string;
  duration_ms: number;
}

export interface PuzzleLeaderboard {
  puzzle_id: string;
  entries: LeaderboardEntry[];
}
