import puzzleData from './puzzles.json';
import type { Puzzle } from '../types/puzzle';

const puzzles = puzzleData as Puzzle[];

export function getAllPuzzles(): Promise<Puzzle[]> {
  return Promise.resolve(puzzles);
}
