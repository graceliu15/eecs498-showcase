import { useEffect, useState, type FormEvent } from 'react';
import { getEditablePuzzle, listEditablePuzzles, retirePuzzle, revisePuzzle } from '../data/puzzleAdminApi';
import type { PuzzleSummary } from '../types/puzzle';
import type { EditablePuzzle, EditablePuzzleStep } from '../types/puzzleAdmin';

interface PuzzleAdminPageProps {
  onCancel: () => void;
  onCatalogChanged: () => void;
}

export function PuzzleAdminPage({ onCancel, onCatalogChanged }: PuzzleAdminPageProps) {
  const [puzzles, setPuzzles] = useState<PuzzleSummary[]>([]);
  const [editing, setEditing] = useState<EditablePuzzle | null>(null);
  const [title, setTitle] = useState('');
  const [startWord, setStartWord] = useState('');
  const [steps, setSteps] = useState<EditablePuzzleStep[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [retiring, setRetiring] = useState<PuzzleSummary | null>(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try { setPuzzles(await listEditablePuzzles()); }
    catch { setError('We could not load the published puzzles. Try again.'); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  const beginEdit = async (puzzle: PuzzleSummary) => {
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const full = await getEditablePuzzle(puzzle.id);
      setEditing(full);
      setTitle(full.title);
      setStartWord(full.startWord);
      setSteps(full.steps);
    } catch {
      setError('We could not open this puzzle for editing. Try again.');
    } finally { setBusy(false); }
  };

  const saveRevision = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await revisePuzzle(editing.id, title, startWord.toUpperCase(), steps.map((step) => ({ ...step, answer: step.answer.toUpperCase() })));
      setEditing(null);
      setMessage(`Published a new version of “${title}”. The previous version and its leaderboard are preserved.`);
      await load();
      onCatalogChanged();
    } catch {
      setError('We could not publish the revised puzzle. Try again.');
    } finally { setBusy(false); }
  };

  const confirmRetire = async () => {
    if (!retiring) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await retirePuzzle(retiring.id);
      setMessage(`“${retiring.title}” was removed from the puzzle list. Its leaderboard is preserved.`);
      setRetiring(null);
      await load();
      onCatalogChanged();
    } catch {
      setError('We could not remove this puzzle from the list. Try again.');
    } finally { setBusy(false); }
  };

  const updateStep = (index: number, key: keyof EditablePuzzleStep, value: string) => {
    setSteps((current) => current.map((step, stepIndex) => stepIndex === index ? { ...step, [key]: value } : step));
  };

  return (
    <main className="page-shell puzzle-admin-shell">
      <div className="view-topbar"><button className="text-button" type="button" onClick={onCancel}>← Puzzle list</button></div>
      <header className="page-heading">
        <p className="eyebrow">Wordplay laboratory</p>
        <h1>Manage puzzles</h1>
        <p className="intro">Published edits create a new version, preserving old runs and best times. Removing a puzzle retires it from play and keeps its leaderboard.</p>
      </header>

      {error && <p className="form-error" role="alert">{error}</p>}
      {message && <p className="form-success" role="status">{message}</p>}

      {editing && (
        <section className="form-panel puzzle-edit-panel" aria-labelledby="puzzle-edit-heading">
          <p className="eyebrow">Editing v{editing.version}</p>
          <h2 id="puzzle-edit-heading">Revise {editing.title}</h2>
          <p className="field-hint">Saving publishes a new version. The current version remains available on its old leaderboard.</p>
          <form className="stacked-form" onSubmit={(event) => void saveRevision(event)}>
            <label>Puzzle title<input required maxLength={100} value={title} onChange={(event) => setTitle(event.currentTarget.value)} /></label>
            <label>Start word<input required maxLength={40} value={startWord} onChange={(event) => setStartWord(event.currentTarget.value.toUpperCase())} /></label>
            <div className="admin-steps-heading"><h3>Clues and answers</h3><button className="secondary-button" type="button" onClick={() => setSteps((current) => [...current, { clue: '', answer: '' }])}>Add clue</button></div>
            {steps.map((step, index) => (
              <fieldset className="admin-step-fieldset" key={index}>
                <legend>Clue {index + 1}</legend>
                <label>Clue<textarea required rows={2} value={step.clue} onChange={(event) => updateStep(index, 'clue', event.currentTarget.value)} /></label>
                <label>Answer<input required value={step.answer} onChange={(event) => updateStep(index, 'answer', event.currentTarget.value.toUpperCase())} /></label>
                {steps.length > 1 && <button className="text-button admin-remove-step" type="button" onClick={() => setSteps((current) => current.filter((_, stepIndex) => stepIndex !== index))}>Remove clue</button>}
              </fieldset>
            ))}
            <div className="admin-form-actions"><button className="primary-button" type="submit" disabled={busy}>{busy ? 'Publishing…' : 'Publish new version'}</button><button className="secondary-button" type="button" disabled={busy} onClick={() => setEditing(null)}>Cancel</button></div>
          </form>
        </section>
      )}

      {retiring && (
        <section className="form-panel retire-confirmation" aria-label="Confirm puzzle removal">
          <h2>Remove {retiring.title} from play?</h2>
          <p>This retires the puzzle. Its leaderboard remains visible, and active runs can finish.</p>
          <div className="admin-form-actions"><button className="danger-button" type="button" disabled={busy} onClick={() => void confirmRetire()}>{busy ? 'Removing…' : 'Retire puzzle'}</button><button className="secondary-button" type="button" disabled={busy} onClick={() => setRetiring(null)}>Cancel</button></div>
        </section>
      )}

      {loading ? <p className="state-message" role="status">Loading published puzzles…</p> : puzzles.length === 0 ? <p className="empty-state">No published puzzles to manage.</p> : (
        <ul className="puzzle-list admin-puzzle-list" aria-label="Published puzzles">
          {puzzles.map((puzzle) => (
            <li className="admin-puzzle-item" key={puzzle.id}>
              <div className="admin-puzzle-summary"><strong>{puzzle.title}</strong><span>v{puzzle.version} · starts {puzzle.startWord.toUpperCase()} · {puzzle.stepCount} clues</span></div>
              <div className="admin-puzzle-actions"><button className="secondary-button" type="button" disabled={busy} onClick={() => void beginEdit(puzzle)}>Edit</button><button className="danger-button" type="button" disabled={busy} onClick={() => { setRetiring(puzzle); setEditing(null); }}>Remove</button></div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
