import type { RefObject } from 'react';
import type { Puzzle } from '../types/puzzle';

interface PuzzlePickerProps {
  puzzles: Puzzle[];
  headingRef: RefObject<HTMLHeadingElement | null>;
  onSelect: (puzzle: Puzzle) => void;
}

export function PuzzlePicker({ puzzles, headingRef, onSelect }: PuzzlePickerProps) {
  return (
    <main className="page-shell">
      <header className="page-heading">
        <p className="eyebrow">A wordplay ladder</p>
        <h1 ref={headingRef} tabIndex={-1}>Choose a puzzle</h1>
        <p className="intro">Solve each clue to climb from the start word to the finish.</p>
      </header>

      {puzzles.length === 0 ? (
        <p className="empty-state">No puzzles available.</p>
      ) : (
        <ul className="puzzle-list" aria-label="Available puzzles">
          {puzzles.map((puzzle) => (
            <li key={puzzle.id}>
              <button
                className="puzzle-card"
                type="button"
                aria-label={`${puzzle.title}, starts with ${puzzle.startWord.toUpperCase()}`}
                onClick={() => onSelect(puzzle)}
              >
                <span className="puzzle-card-title">{puzzle.title}</span>
                <span className="puzzle-card-meta">
                  Start: <strong>{puzzle.startWord.toUpperCase()}</strong>
                  <span aria-hidden="true"> · </span>
                  {puzzle.steps.length} {puzzle.steps.length === 1 ? 'clue' : 'clues'}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
