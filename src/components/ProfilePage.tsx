import { useMemo, useState, type FormEvent } from 'react';
import { deleteAccount, updateUsername, UsernameTakenError } from '../data/profileApi';
import { formatElapsed } from '../game/timer';
import type { LeaderboardPuzzleOption, PersonalBest, PlayerProfile } from '../types/profile';

interface ProfilePageProps {
  profile: PlayerProfile;
  bestTimes: PersonalBest[];
  puzzleOptions: LeaderboardPuzzleOption[];
  onCancel: () => void;
  onSignOut: () => void;
  onProfileUpdated: (profile: PlayerProfile) => void;
  onDeleted: () => void;
}

export function ProfilePage({ profile, bestTimes, puzzleOptions, onCancel, onSignOut, onProfileUpdated, onDeleted }: ProfilePageProps) {
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState(profile.username);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteUnconfirmed, setDeleteUnconfirmed] = useState(false);
  const times = useMemo(() => new Map(bestTimes.map((best) => [best.puzzleId, best.durationMs])), [bestTimes]);
  const orderedPuzzles = [...puzzleOptions].sort((a, b) => a.displayOrder - b.displayOrder || b.version - a.version);

  const saveUsername = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const updated = await updateUsername(profile.userId, username);
      onProfileUpdated(updated);
      setUsername(updated.username);
      setEditing(false);
      setMessage('Username updated.');
    } catch (reason) {
      if (reason instanceof UsernameTakenError) setError(reason.message);
      else setError('We could not update the username. Check the spelling and try again.');
    } finally {
      setBusy(false);
    }
  };

  const removeAccount = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    setDeleteUnconfirmed(false);
    try {
      await deleteAccount();
      onDeleted();
    } catch {
      setDeleteUnconfirmed(true);
      setError('Deletion was not confirmed. Your account may still exist; retry to check its status.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page-shell">
      <div className="view-topbar"><button className="text-button" type="button" onClick={onCancel}>← Puzzle list</button></div>
      <header className="page-heading">
        <p className="eyebrow">Your account</p>
        <h1>Profile</h1>
        {!editing ? (
          <div className="profile-username">
            <p>Username: <strong>{profile.username}</strong></p>
            <button className="secondary-button" type="button" onClick={() => { setUsername(profile.username); setEditing(true); setError(''); setMessage(''); }}>Change username</button>
          </div>
        ) : (
          <form className="inline-form" onSubmit={(event) => void saveUsername(event)}>
            <label htmlFor="new-username">New username</label>
            <input id="new-username" type="text" minLength={3} maxLength={20} required value={username} onChange={(event) => setUsername(event.currentTarget.value)} />
            <button className="primary-button" type="submit" disabled={busy}>Save</button>
            <button className="secondary-button" type="button" disabled={busy} onClick={() => setEditing(false)}>Cancel</button>
          </form>
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
        {message && <p className="form-success" role="status">{message}</p>}
      </header>

      <section className="profile-section" aria-labelledby="bests-heading">
        <h2 id="bests-heading">Personal bests</h2>
        {orderedPuzzles.length === 0 ? <p className="empty-state">No puzzles are available yet.</p> : (
          <ul className="record-list">
            {orderedPuzzles.map((puzzle) => {
              const best = times.get(puzzle.id);
              return (
                <li className="record-card" key={puzzle.id}>
                  <span><strong>{puzzle.title}</strong> <span className="version-label">v{puzzle.version}{puzzle.state === 'retired' ? ' · retired' : ''}</span></span>
                  <span className="record-time">{best === undefined ? 'Not solved yet' : formatElapsed(best)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="profile-actions" aria-label="Account actions">
        <button className="secondary-button" type="button" onClick={onSignOut}>Sign out</button>
        {!confirmDelete ? (
          <button className="danger-button" type="button" onClick={() => { setConfirmDelete(true); setError(''); setDeleteUnconfirmed(false); }}>Delete account</button>
        ) : (
          <div className="delete-confirmation">
            <p>This permanently deletes your profile and saved times.</p>
            {deleteUnconfirmed && <p className="form-error">The last deletion result was not confirmed. Retrying checks the account again.</p>}
            <button className="danger-button" type="button" disabled={busy} onClick={() => void removeAccount()}>{busy ? 'Checking…' : 'Confirm account deletion'}</button>
            <button className="secondary-button" type="button" disabled={busy} onClick={() => setConfirmDelete(false)}>Cancel</button>
          </div>
        )}
      </section>
    </main>
  );
}
