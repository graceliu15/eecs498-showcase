import { useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { AccountMenu } from './components/AccountMenu';
import { AuthForm } from './components/AuthForm';
import { LeaderboardPage } from './components/LeaderboardPage';
import { ProfilePage } from './components/ProfilePage';
import { PuzzleAdminPage } from './components/PuzzleAdminPage';
import { PuzzlePicker } from './components/PuzzlePicker';
import { PuzzlePlay } from './components/PuzzlePlay';
import { getAllPuzzles } from './data/puzzleCatalog';
import { fetchLeaderboardOptions, loadProfile } from './data/profileApi';
import { supabaseClient, supabaseConfigError } from './supabase/client';
import type { PuzzleSummary } from './types/puzzle';
import type { LeaderboardPuzzleOption, PersonalBest, PlayerProfile } from './types/profile';

type CatalogStatus = 'loading' | 'error' | 'loaded';
type Screen = 'puzzles' | 'play' | 'auth' | 'profile' | 'leaderboard' | 'puzzle-admin';

function WordChemistBrand({ onHome }: { onHome: () => void }) {
  return (
    <button className="brand-home-button" type="button" onClick={onHome} aria-label="Word Chemist home" title="Back to puzzles">
      <span className="word-chemist-brand">
        <svg className="brand-flask" viewBox="0 0 48 48" aria-hidden="true">
          <path className="flask-outline" d="M18 5h12M20 5v13L11.7 34.1A5.7 5.7 0 0 0 16.6 43h14.8a5.7 5.7 0 0 0 4.9-8.9L28 18V5" />
          <path className="flask-liquid" d="m16.2 31-4.5 7.1a3.3 3.3 0 0 0 2.8 5h19a3.3 3.3 0 0 0 2.8-5L31.8 31c-4.8 1.9-10.8 1.9-15.6 0Z" />
          <circle className="flask-bubble" cx="20" cy="28" r="2" />
          <circle className="flask-bubble flask-bubble-small" cx="28" cy="24" r="1.3" />
          <path className="flask-glint" d="M16 37h4m4 0h1" />
        </svg>
        <span className="brand-copy">
          <span className="brand-title">Word Chemist</span>
          <span className="brand-caption">The wordplay laboratory</span>
        </span>
      </span>
    </button>
  );
}

export default function App() {
  const [status, setStatus] = useState<CatalogStatus>('loading');
  const [loadError, setLoadError] = useState('');
  const [puzzles, setPuzzles] = useState<PuzzleSummary[]>([]);
  const [selectedPuzzle, setSelectedPuzzle] = useState<PuzzleSummary | null>(null);
  const [selectedLeaderboardId, setSelectedLeaderboardId] = useState<string | undefined>();
  const [runId, setRunId] = useState(0);
  const [screen, setScreen] = useState<Screen>('puzzles');
  const [authInitialMode, setAuthInitialMode] = useState<'signin' | 'signup'>('signin');
  const [user, setUser] = useState<User | null>(null);
  const [recovery, setRecovery] = useState(false);
  const [accountData, setAccountData] = useState<{ profile: PlayerProfile; bestTimes: PersonalBest[]; options: LeaderboardPuzzleOption[] } | null>(null);
  const [accountError, setAccountError] = useState('');
  const [accountLoading, setAccountLoading] = useState(false);
  const [accountRevision, setAccountRevision] = useState(0);
  const pickerHeadingRef = useRef<HTMLHeadingElement>(null);
  const errorHeadingRef = useRef<HTMLHeadingElement>(null);

  const loadPuzzles = async () => {
    setStatus('loading');
    setLoadError('');
    try {
      setPuzzles(await getAllPuzzles());
      setStatus('loaded');
    } catch (reason) {
      setLoadError(reason instanceof Error ? reason.message : 'The puzzle service is unavailable.');
      setStatus('error');
    }
  };

  useEffect(() => { void loadPuzzles(); }, []);

  useEffect(() => {
    if (!supabaseClient) return;
    const recoveryType = new URLSearchParams(window.location.hash.replace(/^#/, '')).get('type')
      ?? new URLSearchParams(window.location.search).get('type');
    if (recoveryType === 'recovery') {
      setRecovery(true);
      setScreen('auth');
    }
    const { data: { subscription } } = supabaseClient.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null);
      if (event === 'PASSWORD_RECOVERY') {
        setRecovery(true);
        setScreen('auth');
      }
      if (event === 'SIGNED_OUT') {
        setAccountData(null);
        setRecovery(false);
      }
    });
    void supabaseClient.auth.getSession().then(({ data }) => setUser(data.session?.user ?? null));
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) {
      setAccountData(null);
      setAccountError('');
      setAccountLoading(false);
      return;
    }
    let active = true;
    setAccountLoading(true);
    setAccountError('');
    void Promise.all([loadProfile(user.id), fetchLeaderboardOptions()]).then(([profileData, options]) => {
      if (active) setAccountData({ ...profileData, options });
    }).catch(() => {
      if (active) setAccountError('Unable to load your profile. Please retry.');
    }).finally(() => { if (active) setAccountLoading(false); });
    return () => { active = false; };
  }, [user?.id, accountRevision]);

  useEffect(() => {
    if (status === 'error') errorHeadingRef.current?.focus();
    if (status === 'loaded' && screen === 'puzzles') pickerHeadingRef.current?.focus();
  }, [status, screen]);

  const navigate = (view: 'auth' | 'profile' | 'leaderboard' | 'puzzle-admin', mode: 'signin' | 'signup' = 'signin') => {
    setRecovery(false);
    setAuthInitialMode(mode);
    setScreen(view);
  };
  const signOut = () => { void supabaseClient?.auth.signOut(); setScreen('puzzles'); };
  const backToPuzzles = () => { setScreen('puzzles'); setSelectedPuzzle(null); };
  const refreshAccount = () => setAccountRevision((revision) => revision + 1);

  if (status === 'loading') {
    return <><header className="site-header"><WordChemistBrand onHome={backToPuzzles} /></header><main className="page-shell state-shell" aria-live="polite"><p>Loading puzzles…</p></main></>;
  }

  if (status === 'error') {
    return (
      <>
        <header className="site-header"><WordChemistBrand onHome={backToPuzzles} /></header>
        <main className="page-shell state-shell">
          <h1 ref={errorHeadingRef} tabIndex={-1}>Unable to load puzzles</h1>
          <p>{supabaseConfigError ?? (loadError || 'Please try again.')}</p>
          <button className="primary-button" type="button" onClick={() => void loadPuzzles()}>Retry</button>
        </main>
      </>
    );
  }

  return (
    <>
      <header className="site-header">
        <WordChemistBrand onHome={backToPuzzles} />
        <AccountMenu username={user ? (accountData?.profile.username ?? 'Player') : null} isPuzzleAdmin={user?.app_metadata?.role === 'puzzle_admin'} onNavigate={navigate} onSignOut={signOut} />
      </header>
      {screen === 'play' && selectedPuzzle && (
        <PuzzlePlay key={`${selectedPuzzle.id}-${runId}`} puzzle={selectedPuzzle} onBack={backToPuzzles} onReplay={() => setRunId((id) => id + 1)} onRankedCompletion={refreshAccount} />
      )}
      {screen === 'auth' && <AuthForm recovery={recovery} initialMode={authInitialMode} onCancel={backToPuzzles} onAuthenticated={() => { setRecovery(false); setScreen('puzzles'); refreshAccount(); }} />}
      {screen === 'profile' && user && accountData && (
        <ProfilePage
          profile={accountData.profile}
          bestTimes={accountData.bestTimes}
          puzzleOptions={accountData.options}
          onCancel={backToPuzzles}
          onSignOut={signOut}
          onProfileUpdated={(profile) => setAccountData((current) => current ? { ...current, profile } : current)}
          onDeleted={() => { setAccountData(null); setUser(null); setScreen('puzzles'); void supabaseClient?.auth.signOut(); }}
        />
      )}
      {screen === 'profile' && user && !accountData && (
        <main className="page-shell state-shell"><h1>Your profile</h1><p role={accountError ? 'alert' : 'status'}>{accountError || (accountLoading ? 'Loading profile…' : 'Profile is unavailable.')}</p><button className="secondary-button" type="button" onClick={refreshAccount}>Retry</button></main>
      )}
      {screen === 'profile' && !user && <main className="page-shell state-shell"><h1>Sign in to view your profile</h1><button className="primary-button" type="button" onClick={() => setScreen('auth')}>Sign in</button></main>}
      {screen === 'leaderboard' && <LeaderboardPage key={selectedLeaderboardId ?? 'all'} initialPuzzleId={selectedLeaderboardId} onCancel={backToPuzzles} />}
      {screen === 'puzzle-admin' && user?.app_metadata?.role === 'puzzle_admin' && <PuzzleAdminPage onCancel={backToPuzzles} onCatalogChanged={() => { void loadPuzzles(); refreshAccount(); }} />}
      {screen === 'puzzle-admin' && user?.app_metadata?.role !== 'puzzle_admin' && <main className="page-shell state-shell"><h1>Admin access required</h1><p>This account cannot manage puzzles.</p><button className="secondary-button" type="button" onClick={backToPuzzles}>Return to puzzles</button></main>}
      {screen === 'puzzles' && (
        <PuzzlePicker
          puzzles={puzzles}
          bestTimes={accountData?.bestTimes ?? []}
          headingRef={pickerHeadingRef}
          onSelect={(puzzle) => { setSelectedPuzzle(puzzle); setScreen('play'); }}
          onViewLeaderboards={(puzzleId) => { setSelectedLeaderboardId(puzzleId); setScreen('leaderboard'); }}
        />
      )}
    </>
  );
}
