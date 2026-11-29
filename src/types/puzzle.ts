export interface PuzzleStep {
  clue: string;
  answer: string;
}

export interface Puzzle {
  id: string;
  title: string;
  startWord: string;
  steps: PuzzleStep[];
}
