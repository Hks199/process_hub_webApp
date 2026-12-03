export type Session = { _id: string; userAgent?: string; createdAt: string; expiresAt: string; current: boolean };
type Props = {
  currentPassword: string;
  nextPassword: string;
  sessions: Session[];
  busy: boolean;
  onCurrentPassword: (value: string) => void;
  onNextPassword: (value: string) => void;
  onChangePassword: () => void;
  onLogoutAll: () => void;
  onRevoke: (session: Session) => void;
};

export function Profile({ currentPassword, nextPassword, sessions, busy, onCurrentPassword, onNextPassword, onChangePassword, onLogoutAll, onRevoke }: Props) {
  return <section>
    <h2>Change password</h2><p>Changing your password signs you out of all sessions.</p>
    <form onSubmit={event => { event.preventDefault(); onChangePassword(); }}>
      <div className="form-grid"><label>Current password<input type="password" autoComplete="current-password" required value={currentPassword} onChange={event => onCurrentPassword(event.target.value)} /></label><label>New password<input type="password" autoComplete="new-password" required minLength={12} value={nextPassword} onChange={event => onNextPassword(event.target.value)} /></label></div>
      <button disabled={busy}>Change password</button>
    </form>
    <h2>Signed-in devices</h2><p>Sign out individual devices or all devices.</p>
    <button className="secondary" disabled={busy} onClick={onLogoutAll}>Sign out all devices</button>
    {sessions.length === 0 && <p>No active sessions were returned.</p>}
    {sessions.map(session => <div className="list-row" key={session._id}><span>{session.current ? 'This device' : 'Other device'}<small>{session.userAgent || 'Unknown device'} / Signed in {new Date(session.createdAt).toLocaleString()}</small></span><button className="secondary" disabled={busy} onClick={() => onRevoke(session)}>Sign out device</button></div>)}
  </section>;
}
