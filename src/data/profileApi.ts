import { requireSupabaseClient } from '../supabase/client';
import type { LeaderboardPuzzleOption, PersonalBest, PlayerProfile, PuzzleLeaderboard } from '../types/profile';

interface ProfileRow { user_id: string; username: string }
interface BestTimeRow { puzzle_id: string; duration_ms: number; completed_at: string }
interface PuzzleOptionRow {
  id: string;
  series_id: string;
  version: number;
  title: string;
  display_order: number;
  step_count: number;
  state: 'published' | 'retired';
}

export class UsernameTakenError extends Error {
  constructor() { super('That username is already taken.'); this.name = 'UsernameTakenError'; }
}

export async function loadProfile(userId: string): Promise<{ profile: PlayerProfile; bestTimes: PersonalBest[] }> {
  const client = requireSupabaseClient();
  const [{ data: profileRow, error: profileError }, { data: bestRows, error: bestError }] = await Promise.all([
    client.from('profiles').select('user_id,username').eq('user_id', userId).single(),
    client.from('best_times').select('puzzle_id,duration_ms,completed_at').eq('user_id', userId),
  ]);
  if (profileError) throw profileError;
  if (bestError) throw bestError;
  const row = profileRow as ProfileRow;
  return {
    profile: { userId: row.user_id, username: row.username },
    bestTimes: ((bestRows ?? []) as BestTimeRow[]).map((best) => ({
      puzzleId: best.puzzle_id,
      durationMs: best.duration_ms,
      completedAt: best.completed_at,
    })),
  };
}

export async function updateUsername(userId: string, username: string): Promise<PlayerProfile> {
  const { data, error } = await requireSupabaseClient().from('profiles')
    .update({ username: username.trim() })
    .eq('user_id', userId)
    .select('user_id,username')
    .single();
  if (error) {
    if (error.code === '23505' || error.message.includes('username_taken')) throw new UsernameTakenError();
    throw error;
  }
  const row = data as ProfileRow;
  return { userId: row.user_id, username: row.username };
}

export async function fetchLeaderboardOptions(): Promise<LeaderboardPuzzleOption[]> {
  const { data, error } = await requireSupabaseClient().functions.invoke('leaderboard', { body: { action: 'list' } });
  if (error) throw error;
  const response = data as { puzzles: PuzzleOptionRow[] };
  return (response.puzzles ?? []).map((row) => ({
    id: row.id,
    seriesId: row.series_id,
    version: row.version,
    title: row.title,
    displayOrder: row.display_order,
    stepCount: row.step_count,
    state: row.state,
  }));
}

export async function fetchLeaderboard(puzzleId: string): Promise<PuzzleLeaderboard> {
  const { data, error } = await requireSupabaseClient().functions.invoke('leaderboard', { body: { action: 'get', puzzle_id: puzzleId } });
  if (error) throw error;
  return data as PuzzleLeaderboard;
}

export async function deleteAccount(): Promise<void> {
  let timer = 0;
  const timeout = new Promise<never>((_, reject) => {
    timer = window.setTimeout(() => reject(new Error('deletion_unconfirmed')), 15_000);
  });
  try {
    const request = requireSupabaseClient().functions.invoke('account-delete', { body: {} });
    const { data, error } = await Promise.race([request, timeout]);
    if (error) throw error;
    if (!(data as { success?: boolean } | null)?.success) throw new Error('deletion_unconfirmed');
  } finally {
    window.clearTimeout(timer);
  }
}
