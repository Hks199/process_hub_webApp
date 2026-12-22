import { ErrorToast } from '../../components/Toast';
import { roleLabel } from '../../utils/format';
import { PasswordInput } from '../../components/PasswordInput';
import { useEffect, useState } from 'react';
export type Session = { _id: string; userAgent?: string; createdAt: string; expiresAt: string; current: boolean };
type ProfileData = { name: string; email: string; mobile: string; employeeId: string; role: string; jobTitle: string; department: string; location: string; contactPhone: string; bio: string; photoAvailable: boolean; createdAt?: string };
type Props = {
  api: (path: string, options?: RequestInit) => Promise<any>;
  binaryRequest: (path: string, method: string, body: Blob, contentType: string) => Promise<any>;
  run: (fn: () => Promise<void>) => Promise<void>;
  onName: (name: string) => void;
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

export function Profile({ api, binaryRequest, run, onName, currentPassword, nextPassword, sessions, busy, onCurrentPassword, onNextPassword, onChangePassword, onLogoutAll, onRevoke }: Props) {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [photo, setPhoto] = useState('');
  const [loadError, setLoadError] = useState('');
  const [message, setMessage] = useState('');
  const load = async () => { const value: ProfileData = await api('/me/profile'); setProfile(value); if (value.photoAvailable) { const image = await api('/me/photo'); setPhoto(`data:${image.contentType};base64,${image.data}`); } else setPhoto(''); };
  useEffect(() => { let active = true; (async () => { try { const value: ProfileData = await api('/me/profile'); if (!active) return; setProfile(value); if (value.photoAvailable) { const image = await api('/me/photo'); if (active) setPhoto(`data:${image.contentType};base64,${image.data}`); } } catch { if (active) setLoadError('Unable to load profile. Please try again.'); } })(); return () => { active = false; }; }, [api]);
  const update = (key: keyof ProfileData, value: string) => setProfile(old => old ? { ...old, [key]: value } : old);
  return <section>
    <h2>My profile</h2><p>Manage your personal details and profile picture.</p>
    {loadError && <><ErrorToast message={loadError}/><button className="secondary" onClick={() => void run(async () => { await load(); setLoadError(''); })}>Retry</button></>}
    {!profile && !loadError && <p>Loading profile...</p>}
    {profile && <>
      <div className="profile-picture">{photo ? <img src={photo} alt="Your profile" /> : <div className="profile-placeholder" aria-label="No profile picture">{profile.name.slice(0, 1).toUpperCase()}</div>}<div><strong>Profile picture</strong><p>JPEG, PNG or WebP, up to 2 MB.</p><label className="profile-upload">Choose picture<input type="file" accept="image/jpeg,image/png,image/webp" disabled={busy} onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; if (!file) return; void run(async () => { if (!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size > 2*1024*1024 || !file.size) throw new Error('Choose a JPEG, PNG or WebP picture up to 2 MB.'); const result = await binaryRequest('/me/photo','PUT',file,file.type); await load(); setMessage('Profile picture updated.'); if(result.cleanupPending) throw new Error('Picture saved, but the old picture could not be removed. Contact an administrator.'); }); }} /></label>{profile.photoAvailable && <button type="button" className="secondary" disabled={busy} onClick={() => void run(async () => { const result = await api('/me/photo', {method:'DELETE'}); await load(); setMessage('Profile picture removed.'); if(result.cleanupPending) throw new Error('Picture removed, but the stored file could not be deleted. Contact an administrator.'); })}>Remove picture</button>}</div></div>
      {message && <p role="status">{message}</p>}
      <h3>Account details</h3><div className="profile-account"><p><strong>Email</strong><br />{profile.email || 'Not provided'}</p><p><strong>Sign-in mobile</strong><br />{profile.mobile || 'Not provided'}</p><p><strong>Employee ID</strong><br />{profile.employeeId || 'Not provided'}</p><p><strong>Role</strong><br />{roleLabel(profile.role)}</p>{profile.createdAt && <p><strong>Member since</strong><br />{new Date(profile.createdAt).toLocaleDateString()}</p>}</div><p>Contact an administrator to change your sign-in details or role.</p>
      <h3>Personal details</h3><form onSubmit={event => { event.preventDefault(); void run(async () => { const {name,jobTitle,department,location,contactPhone,bio} = profile; const saved: ProfileData = await api('/me/profile',{method:'PATCH',body:JSON.stringify({name,jobTitle,department,location,contactPhone,bio})}); setProfile(saved); onName(saved.name); setMessage('Profile details saved.'); }); }}><div className="form-grid">{([['name','Full name',160],['jobTitle','Job title',120],['department','Department',120],['location','Location',120],['contactPhone','Contact number',40]] as const).map(([key,title,max]) => <label key={key}>{title}<input value={profile[key]} required={key==='name'} maxLength={max} disabled={busy} onChange={e => update(key,e.target.value)} /></label>)}<label>About me<textarea value={profile.bio} maxLength={1000} disabled={busy} onChange={e => update('bio',e.target.value)} /></label></div><button disabled={busy}>Save profile</button></form>
    </>}
    <h2>Change password</h2><p>Changing your password signs you out of all sessions.</p>
    <form onSubmit={event => { event.preventDefault(); onChangePassword(); }}>
      <div className="form-grid"><label>Current password<PasswordInput visibilityLabel="current password" autoComplete="current-password" required value={currentPassword} onChange={event => onCurrentPassword(event.target.value)} /></label><label>New password<PasswordInput visibilityLabel="new password" autoComplete="new-password" required minLength={12} value={nextPassword} onChange={event => onNextPassword(event.target.value)} /></label></div>
      <button disabled={busy}>Change password</button>
    </form>
    <h2>Signed-in devices</h2><p>Sign out individual devices or all devices.</p>
    <button className="secondary" disabled={busy} onClick={onLogoutAll}>Sign out all devices</button>
    {sessions.length === 0 && <p>No active sessions were returned.</p>}
    {sessions.map(session => <div className="list-row" key={session._id}><span>{session.current ? 'This device' : 'Other device'}<small>{session.userAgent || 'Unknown device'} / Signed in {new Date(session.createdAt).toLocaleString()}</small></span><button className="secondary" disabled={busy} onClick={() => onRevoke(session)}>Sign out device</button></div>)}
  </section>;
}
