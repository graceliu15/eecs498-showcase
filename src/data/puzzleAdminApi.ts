import { requireSupabaseClient } from '../supabase/client';
import type { PuzzleSummary } from '../types/puzzle';
import type { EditablePuzzle, EditablePuzzleStep } from '../types/puzzleAdmin';

interface PuzzleRow {
  id: string;
  series_id: string;
  version: number;
  title: string;
  start_word: string;
  display_order: number;
  step_count: number;
}

interface PuzzleStepRow { step_index: number; clue: string; answer: string }

function fromRow(row: PuzzleRow): PuzzleSummary {
  return {
    id: row.id,
    seriesId: row.series_id,
    version: row.version,
    title: row.title,
    startWord: row.start_word,
    displayOrder: row.display_order,
    stepCount: row.step_count,
  };
}

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await requireSupabaseClient().functions.invoke('puzzle-admin', { body });
  if (error) throw error;
  const response = data as { error?: string } | null;
  if (response?.error) throw new Error(response.error);
  return data as T;
}

export async function listEditablePuzzles(): Promise<PuzzleSummary[]> {
  const { puzzles } = await invoke<{ puzzles: PuzzleRow[] }>({ action: 'list' });
  return (puzzles ?? []).map(fromRow);
}

export async function getEditablePuzzle(puzzleId: string): Promise<EditablePuzzle> {
  const { puzzle, steps } = await invoke<{ puzzle: PuzzleRow; steps: PuzzleStepRow[] }>({ action: 'get', puzzle_id: puzzleId });
  return { ...fromRow(puzzle), steps: steps.map(({ clue, answer }) => ({ clue, answer })) };
}

export async function revisePuzzle(puzzleId: string, title: string, startWord: string, steps: EditablePuzzleStep[]): Promise<void> {
  await invoke({ action: 'revise', puzzle_id: puzzleId, title, start_word: startWord, steps });
}

export async function retirePuzzle(puzzleId: string): Promise<void> {
  await invoke({ action: 'retire', puzzle_id: puzzleId });
}
