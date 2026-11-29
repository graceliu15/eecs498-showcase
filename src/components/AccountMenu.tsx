interface AccountMenuProps {
  username: string | null;
  onNavigate: (view: 'auth' | 'profile' | 'leaderboard', authMode?: 'signin' | 'signup') => void;
  onSignOut: () => void;
}

export function AccountMenu({ username, onNavigate, onSignOut }: AccountMenuProps) {
  return (
    <nav className="account-menu" aria-label="Account">
      {username ? (
        <>
          <span className="account-username">Signed in as <strong>{username}</strong></span>
          <button className="text-button" type="button" onClick={() => onNavigate('profile')}>Profile</button>
          <button className="text-button" type="button" onClick={() => onNavigate('leaderboard')}>Leaderboards</button>
          <button className="text-button" type="button" onClick={onSignOut}>Sign out</button>
        </>
      ) : (
        <>
          <button className="text-button" type="button" onClick={() => onNavigate('leaderboard')}>Leaderboards</button>
          <button className="secondary-button" type="button" onClick={() => onNavigate('auth')}>Sign in</button>
          <button className="primary-button" type="button" onClick={() => onNavigate('auth', 'signup')}>Create account</button>
        </>
      )}
    </nav>
  );
}
