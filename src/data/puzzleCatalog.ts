import type { PuzzleSummary } from '../types/puzzle';
import { requireSupabaseClient } from '../supabase/client';

interface PuzzleSummaryRow {
  id: string;
  series_id: string;
  version: number;
  title: string;
  start_word: string;
  display_order: number;
  step_count: number;
}

export async function getAllPuzzles(): Promise<PuzzleSummary[]> {
  const { data, error } = await requireSupabaseClient()
    .from('puzzle_summaries')
    .select('id,series_id,version,title,start_word,display_order,step_count')
    .order('display_order', { ascending: true });
  if (error) throw error;
  return ((data ?? []) as PuzzleSummaryRow[]).map((row) => ({
    id: row.id,
    seriesId: row.series_id,
    version: row.version,
    title: row.title,
    startWord: row.start_word,
    displayOrder: row.display_order,
    stepCount: row.step_count,
  }));
}
