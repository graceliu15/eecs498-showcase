import { useEffect, useRef, useState } from 'react';
import { getAllPuzzles } from './data/puzzleCatalog';
import type { Puzzle } from './types/puzzle';
import { PuzzlePicker } from './components/PuzzlePicker';
import { PuzzlePlay } from './components/PuzzlePlay';

type CatalogStatus = 'loading' | 'error' | 'loaded';

export default function App() {
  const [status, setStatus] = useState<CatalogStatus>('loading');
  const [retrying, setRetrying] = useState(false);
  const [puzzles, setPuzzles] = useState<Puzzle[]>([]);
  const [selectedPuzzle, setSelectedPuzzle] = useState<Puzzle | null>(null);
  const [runId, setRunId] = useState(0);
  const pickerHeadingRef = useRef<HTMLHeadingElement>(null);
  const errorHeadingRef = useRef<HTMLHeadingElement>(null);

  const loadPuzzles = async (isRetry = false) => {
    setStatus('loading');
    setRetrying(isRetry);
    try {
      const catalog = await getAllPuzzles();
      setPuzzles(catalog);
      setStatus('loaded');
    } catch {
      setStatus('error');
    } finally {
      setRetrying(false);
    }
  };

  useEffect(() => {
    void loadPuzzles();
  }, []);

  useEffect(() => {
    if (status === 'error') errorHeadingRef.current?.focus();
    if (status === 'loaded' && selectedPuzzle === null) pickerHeadingRef.current?.focus();
  }, [status, selectedPuzzle]);

  if (status === 'loading') {
    return (
      <main className="page-shell state-shell" aria-live="polite">
        <p>Loading puzzles…</p>
        {retrying && <button className="primary-button" type="button" disabled>Retry</button>}
      </main>
    );
  }

  if (status === 'error') {
    return (
      <main className="page-shell state-shell">
        <h1 ref={errorHeadingRef} tabIndex={-1}>Unable to load puzzles</h1>
        <p>Please try again.</p>
        <button className="primary-button" type="button" onClick={() => void loadPuzzles(true)}>
          Retry
        </button>
      </main>
    );
  }

  if (selectedPuzzle) {
    return (
      <PuzzlePlay
        key={`${selectedPuzzle.id}-${runId}`}
        puzzle={selectedPuzzle}
        onBack={() => setSelectedPuzzle(null)}
        onReplay={() => setRunId((id) => id + 1)}
      />
    );
  }

  return (
    <PuzzlePicker
      puzzles={puzzles}
      headingRef={pickerHeadingRef}
      onSelect={setSelectedPuzzle}
    />
  );
}
