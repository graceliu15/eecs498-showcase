import type { RefObject } from 'react';
import type { PuzzleSummary } from '../types/puzzle';
import type { PersonalBest } from '../types/profile';
import { formatElapsed } from '../game/timer';

interface PuzzlePickerProps {
  puzzles: PuzzleSummary[];
  bestTimes: PersonalBest[];
  headingRef: RefObject<HTMLHeadingElement | null>;
  onSelect: (puzzle: PuzzleSummary) => void;
  onViewLeaderboards: (puzzleId?: string) => void;
}

export function PuzzlePicker({ puzzles, bestTimes, headingRef, onSelect, onViewLeaderboards }: PuzzlePickerProps) {
  const bestByPuzzle = new Map(bestTimes.map((best) => [best.puzzleId, best.durationMs]));
  const versionsPerSeries = new Map<string, number>();
  for (const puzzle of puzzles) versionsPerSeries.set(puzzle.seriesId, (versionsPerSeries.get(puzzle.seriesId) ?? 0) + 1);
  return (
    <main className="page-shell">
      <header className="page-heading">
        <p className="eyebrow">A wordplay ladder</p>
        <h1 ref={headingRef} tabIndex={-1}>Choose a puzzle</h1>
        <p className="intro">Solve each clue to climb from the start word to the finish.</p>
        <button className="text-button picker-leaderboard-link" type="button" onClick={() => onViewLeaderboards()}>Browse leaderboards →</button>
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
                aria-label={`${puzzle.title}${versionsPerSeries.get(puzzle.seriesId)! > 1 ? ` version ${puzzle.version}` : ''}, starts with ${puzzle.startWord.toUpperCase()}`}
                onClick={() => onSelect(puzzle)}
              >
                <span className="puzzle-card-title">{puzzle.title}{versionsPerSeries.get(puzzle.seriesId)! > 1 && <span className="version-label">v{puzzle.version}</span>}</span>
                <span className="puzzle-card-meta">
                  Start: <strong>{puzzle.startWord.toUpperCase()}</strong>
                  <span aria-hidden="true"> · </span>
                  {puzzle.stepCount} {puzzle.stepCount === 1 ? 'clue' : 'clues'}
                </span>
                {bestByPuzzle.has(puzzle.id) && <span className="personal-best">Your best: {formatElapsed(bestByPuzzle.get(puzzle.id)!)}</span>}
              </button>
              <button className="puzzle-board-link" type="button" onClick={() => onViewLeaderboards(puzzle.id)}>View leaderboard</button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
