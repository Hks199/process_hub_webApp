import { ErrorToast } from '../../components/Toast';
import React, { useEffect, useState } from 'react';
import { request } from '../../services/http';
import logo from '../../assets/SUNVIKA_Logo.png';
import { snapshotSelectedFiles, uploadSequentially } from './uploadQueue';
import './installer.css';
type Evidence = { id: string; kind: 'PHOTO'|'VIDEO' };
type Session = { customerName: string; minimumPhotos: number; files: Evidence[] };
const fragment = window.location.hash.slice(1);
if (fragment && /^[A-Za-z0-9_-]{43}$/.test(fragment)) { sessionStorage.setItem('installation-token', fragment); history.replaceState(null, '', window.location.pathname); }
const token = sessionStorage.getItem('installation-token') || '';
export function InstallerPortal() {
  const [info, setInfo] = useState<Session|null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false), [done, setDone] = useState(false), [progress, setProgress] = useState('');
  useEffect(() => { if (!token) { setError('This link is invalid. Please ask the operations team for a new one.'); return; } void request('/installer/session', token).then(r => r.json()).then(setInfo).catch(e => setError(e.message)); }, []);
  const photos = info?.files.filter(f => f.kind === 'PHOTO').length || 0, videos = info?.files.filter(f => f.kind === 'VIDEO').length || 0;
  async function upload(files: File[]) {
    if (!files.length || !info) return;
    setBusy(true); setError('');
    try {
      await uploadSequentially(files, async file => {
        const result = await request('/installer/upload', token, { method: 'PUT', headers: { 'Content-Type': file.type }, body: file });
        const updated = await result.json();
        setInfo(old => old ? { ...old, files: updated.files } : old);
      }, (index, total, file) => setProgress(`Uploading ${index} of ${total}: ${file.name}`));
    } catch (e) { setError(e instanceof Error ? e.message : 'Upload failed. Please retry.'); }
    finally { setProgress(''); setBusy(false); }
  }
  async function submit() { setBusy(true); setError(''); try { await request('/installer/submit', token, {method:'POST'}); sessionStorage.removeItem('installation-token'); setDone(true); } catch(e) { setError(e instanceof Error ? e.message : 'Could not submit.'); } finally { setBusy(false); } }
  return <main className="installer-page"><header><img src={logo} alt="Sunvika"/><span>INSTALLATION PORTAL</span></header><section className="installer-card">{done ? <><div className="installer-badge">✓ SUBMITTED</div><h1>Thank you!</h1><p>Your installation evidence has been sent to the Sunvika operations team for verification.</p></> : <><div className="installer-badge">INSTALLATION EVIDENCE</div><h1>Finish your installation</h1><p>Upload clear photographs and a video of the completed installation for <strong>{info?.customerName || 'the customer'}</strong>.</p>{<ErrorToast message={error}/> }{info&&<><div className="installer-counts"><div><strong>{photos} / {info.minimumPhotos}</strong><span>Photos uploaded</span></div><div><strong>{videos} / 1</strong><span>Videos uploaded</span></div></div><p>Select multiple photos at once. At least {info.minimumPhotos} photos and one video are required. Photos: JPEG, PNG or WebP up to 10 MB each. Video: MP4 or MOV up to 50 MB.</p><div className="installer-actions"><label>Choose multiple photos<input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={busy} onChange={e=>{const files=snapshotSelectedFiles(e.currentTarget.files);e.currentTarget.value='';void upload(files);}}/></label><label>Choose video<input type="file" accept="video/mp4,video/quicktime" disabled={busy} onChange={e=>{const files=snapshotSelectedFiles(e.currentTarget.files);e.currentTarget.value='';void upload(files);}}/></label></div>{progress&&<p role="status">{progress}</p>}<button className="installer-submit" disabled={busy||photos<info.minimumPhotos||videos<1} onClick={()=>void submit()}>Submit installation for verification</button><small>Keep this page open until all uploads finish. The team will verify the installation before marking it complete.</small></>}</>}</section><footer>Sunvika Pvt. Ltd. · Powered by Process Hub</footer></main>;
}
