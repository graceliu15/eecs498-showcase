import { useEffect, useState, type FormEvent } from 'react';
import { getAuthRedirectUrl, requireSupabaseClient } from '../supabase/client';

type AuthMode = 'signin' | 'signup' | 'reset' | 'update-password';

interface AuthFormProps {
  recovery: boolean;
  initialMode?: 'signin' | 'signup';
  onCancel: () => void;
  onAuthenticated: () => void;
}

const usernamePattern = /^[A-Za-z0-9_]{3,20}$/;

export function AuthForm({ recovery, initialMode = 'signin', onCancel, onAuthenticated }: AuthFormProps) {
  const [mode, setMode] = useState<AuthMode>(recovery ? 'update-password' : initialMode);
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (recovery) setMode('update-password');
  }, [recovery]);

  const changeMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setMessage('');
    setError('');
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage('');
    setError('');
    try {
      const auth = requireSupabaseClient().auth;
      if (mode === 'signup') {
        const normalizedUsername = username.trim();
        if (!usernamePattern.test(normalizedUsername)) {
          setError('Choose a username with 3–20 letters, numbers, or underscores.');
          return;
        }
        const { data, error: signUpError } = await auth.signUp({
          email: email.trim(),
          password,
          options: { data: { username: normalizedUsername }, emailRedirectTo: getAuthRedirectUrl() },
        });
        if (signUpError) {
          const detail = `${signUpError.message} ${signUpError.code ?? ''}`.toLowerCase();
          if (detail.includes('username_taken') || detail.includes('duplicate key')) {
            setError('That username is already taken. Choose another one.');
          } else if (detail.includes('username_invalid')) {
            setError('Choose a username with 3–20 letters, numbers, or underscores.');
          } else {
            setError('We could not create the account. Please check your details and try again.');
          }
          return;
        }
        if (!data.session) {
          setMessage('Your account and username are ready. Check your email to confirm before signing in.');
          setMode('signin');
          return;
        }
        onAuthenticated();
        return;
      }

      if (mode === 'signin') {
        const { error: signInError } = await auth.signInWithPassword({ email: email.trim(), password });
        if (signInError) {
          setError('We could not sign you in. Check your email and password, then try again.');
          return;
        }
        onAuthenticated();
        return;
      }

      if (mode === 'reset') {
        const { error: resetError } = await auth.resetPasswordForEmail(email.trim(), { redirectTo: getAuthRedirectUrl() });
        if (resetError) throw resetError;
        setMessage('If an account uses that email, a password reset link is on its way.');
        return;
      }

      const { error: updateError } = await auth.updateUser({ password });
      if (updateError) throw updateError;
      setPassword('');
      setMessage('Your password has been updated.');
      onAuthenticated();
    } catch {
      setError(mode === 'update-password' ? 'We could not update the password. Reopen the reset link and try again.' : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const title = mode === 'signup' ? 'Create your account' : mode === 'reset' ? 'Reset your password' : mode === 'update-password' ? 'Choose a new password' : 'Sign in';
  return (
      <section className="page-shell">
      <div className="view-topbar">
        <button className="text-button" type="button" onClick={onCancel}>← Back to puzzles</button>
      </div>
      <section className="form-panel" aria-labelledby="auth-heading">
        <p className="eyebrow">Player account</p>
        <h1 id="auth-heading">{title}</h1>
        {!recovery && mode !== 'update-password' && (
          <div className="segmented-control" aria-label="Account action">
            <button type="button" className={mode === 'signin' ? 'selected' : ''} aria-pressed={mode === 'signin'} onClick={() => changeMode('signin')}>Sign in</button>
            <button type="button" className={mode === 'signup' ? 'selected' : ''} aria-pressed={mode === 'signup'} onClick={() => changeMode('signup')}>Create account</button>
          </div>
        )}
        <form className="stacked-form" onSubmit={(event) => void submit(event)}>
          {mode !== 'update-password' && (
            <label htmlFor="auth-email">Email
              <input id="auth-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.currentTarget.value)} />
            </label>
          )}
          {mode === 'signup' && (
            <label htmlFor="auth-username">Username
              <input id="auth-username" type="text" autoComplete="username" minLength={3} maxLength={20} required value={username} onChange={(event) => setUsername(event.currentTarget.value)} aria-describedby="username-rule" />
              <span className="field-hint" id="username-rule">3–20 letters, numbers, or underscores. This name appears on leaderboards.</span>
            </label>
          )}
          {mode !== 'reset' && (
            <label htmlFor="auth-password">{mode === 'update-password' ? 'New password' : 'Password'}
              <input id="auth-password" type="password" autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} minLength={8} required value={password} onChange={(event) => setPassword(event.currentTarget.value)} />
            </label>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          {message && <p className="form-success" role="status">{message}</p>}
          <button className="primary-button form-submit" type="submit" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'reset' ? 'Send reset link' : mode === 'update-password' ? 'Save new password' : 'Sign in'}
          </button>
        </form>
        {!recovery && mode === 'signin' && <button className="text-button form-link" type="button" onClick={() => changeMode('reset')}>Forgot password?</button>}
        {!recovery && mode === 'reset' && <button className="text-button form-link" type="button" onClick={() => changeMode('signin')}>Back to sign in</button>}
      </section>
      </section>
  );
}
