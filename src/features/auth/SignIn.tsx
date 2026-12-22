import { ErrorToast } from '../../components/Toast';
import { PasswordInput } from '../../components/PasswordInput';

type Props = {
  logo: string;
  identifier: string;
  password: string;
  error: string;
  message: string;
  busy: boolean;
  onIdentifierChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSubmit: () => void;
};

export function SignIn({ logo, identifier, password, error, message, busy, onIdentifierChange, onPasswordChange, onSubmit }: Props) {
  return <main className="login">
    <div className="login-card">
      <div className="brand"><img src={logo} alt="Sunvika" /><span className="brand-label">Process Hub</span></div>
      <h1>Work moves<br /><em>better together.</em></h1>
      <p>Sign in to manage your customer journey, from the first review to final subsidy.</p>
      <form onSubmit={event => { event.preventDefault(); onSubmit(); }}>
        <label>Email, mobile number or employee ID<input type="text" autoComplete="username" required value={identifier} onChange={event => onIdentifierChange(event.target.value)} /></label>
        <label>Password<PasswordInput visibilityLabel="password" autoComplete="current-password" required value={password} onChange={event => onPasswordChange(event.target.value)} /></label>
        {<ErrorToast message={error}/> }
        {message && <p role="status">{message}</p>}
        <button disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
      </form>
    </div>
    <div className="login-aside"><span>OPERATIONS, CONNECTED</span><h2>Every stage.<br />One clear view.</h2><p>A shared workspace for the people moving solar projects forward.</p><div className="sun" aria-hidden="true">☼</div></div>
  </main>;
}
