import { useEffect, useRef, useState } from 'react';
import { fetchLeaderboard, fetchLeaderboardOptions } from '../data/profileApi';
import { formatElapsed } from '../game/timer';
import type { LeaderboardPuzzleOption, PuzzleLeaderboard } from '../types/profile';

interface LeaderboardPageProps {
  onCancel: () => void;
  initialPuzzleId?: string;
}

function optionLabel(puzzle: LeaderboardPuzzleOption): string {
  return `${puzzle.title} · v${puzzle.version}${puzzle.state === 'retired' ? ' (retired)' : ''}`;
}

export function LeaderboardPage({ onCancel, initialPuzzleId }: LeaderboardPageProps) {
  const [options, setOptions] = useState<LeaderboardPuzzleOption[]>([]);
  const [selectedId, setSelectedId] = useState(initialPuzzleId ?? '');
  const [board, setBoard] = useState<PuzzleLeaderboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshCount, setRefreshCount] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    let active = true;
    void fetchLeaderboardOptions().then((items) => {
      if (!active) return;
      setOptions(items);
      setSelectedId((current) => current && items.some((item) => item.id === current) ? current : items[0]?.id ?? '');
    }).catch(() => {
      if (active) { setError('Unable to load puzzle rankings.'); setLoading(false); }
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selectedId) { setBoard(null); setLoading(false); return; }
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError('');
    void fetchLeaderboard(selectedId).then((result) => {
      if (currentRequest === requestId.current) setBoard(result);
    }).catch(() => {
      if (currentRequest === requestId.current) setError('Unable to load this leaderboard. Please retry.');
    }).finally(() => {
      if (currentRequest === requestId.current) setLoading(false);
    });
    return () => { requestId.current += 1; };
  }, [selectedId, refreshCount]);

  const retry = () => {
    if (!selectedId) {
      setLoading(true);
      setError('');
      void fetchLeaderboardOptions().then((items) => {
        setOptions(items);
        setSelectedId(items[0]?.id ?? '');
      }).catch(() => setError('Unable to load puzzle rankings.')).finally(() => setLoading(false));
      return;
    }
    setRefreshCount((count) => count + 1);
  };

  return (
    <main className="page-shell">
      <div className="view-topbar"><button className="text-button" type="button" onClick={onCancel}>← Puzzle list</button></div>
      <header className="page-heading">
        <p className="eyebrow">Fastest verified solves</p>
        <h1>Leaderboards</h1>
        <label className="select-label" htmlFor="leaderboard-puzzle">Puzzle
          <select id="leaderboard-puzzle" value={selectedId} onChange={(event) => setSelectedId(event.currentTarget.value)} disabled={options.length === 0}>
            {options.length === 0 ? <option value="">No puzzles available</option> : options.map((option) => <option value={option.id} key={option.id}>{optionLabel(option)}</option>)}
          </select>
        </label>
      </header>
      {loading && <p className="state-message" aria-live="polite">Loading leaderboard…</p>}
      {error && <div className="error-panel"><p role="alert">{error}</p><button className="secondary-button" type="button" onClick={retry}>Retry</button></div>}
      {!loading && !error && selectedId && board && board.entries.length === 0 && <p className="empty-state">No times recorded for this puzzle yet.</p>}
      {!loading && !error && board && board.entries.length > 0 && (
        <div className="table-scroll">
          <table className="leaderboard-table">
            <caption className="visually-hidden">Top puzzle solve times</caption>
            <thead><tr><th scope="col">Rank</th><th scope="col">Username</th><th scope="col">Time</th></tr></thead>
            <tbody>{board.entries.map((entry, index) => (
              <tr key={`${entry.rank}-${entry.username}-${index}`}>
                <td>{entry.rank}</td><td>{entry.username}</td><td>{formatElapsed(entry.duration_ms)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}
    </main>
  );
}
