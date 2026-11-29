import type { PuzzleSummary } from './puzzle';

export interface EditablePuzzleStep {
  clue: string;
  answer: string;
}

export interface EditablePuzzle extends PuzzleSummary {
  steps: EditablePuzzleStep[];
}
