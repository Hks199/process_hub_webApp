import { useEffect, useRef, useState } from 'react';
import { validUpload, type UploadKind } from './uploadValidation';

type Upload = { uploadId: string; key: string; kind: string; category?: string };
type Props = {
  caseId: string;
  kind: UploadKind;
  category: string;
  request: (path: string, options?: RequestInit) => Promise<Response>;
  onConfirmed: (upload: Upload) => Promise<void>;
  onVersionChange: () => Promise<void>;
  onLockChange: (locked: boolean) => void;
};

export function CaseUpload({ caseId, kind, category, request, onConfirmed, onVersionChange, onLockChange }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [registration, setRegistration] = useState<Upload | null>(null);
  const [working, setWorking] = useState(false);
  const [canCancel, setCanCancel] = useState(false);
  const [message, setMessage] = useState('');
  const controller = useRef<AbortController | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; controller.current?.abort(); }; }, []);

  async function send() {
    if (!file || working) return;
    if (!validUpload(kind, file.type, file.size)) {
      setMessage('Choose a supported file between 1 byte and 10 MB.');
      return;
    }
    let reservation = registration;
    onLockChange(true);
    setWorking(true);
    setMessage('Uploading and scanning file…');
    try {
      let upload = reservation;
      if (!upload) {
        const response = await request(`/cases/${caseId}/uploads`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind, contentType: file.type, ...(kind === 'INSTALLATION_PHOTO' ? { category } : {}) }),
        });
        const result: { uploadId: string; key: string } = await response.json();
        if (!mounted.current) return;
        upload = { ...result, kind, ...(kind === 'INSTALLATION_PHOTO' ? { category } : {}) };
        reservation = upload;
        setRegistration(upload);
        await onVersionChange();
      }
      controller.current = new AbortController();
      setCanCancel(true);
      await request(`/cases/${caseId}/uploads/${upload.uploadId}/content`, {
        method: 'PUT', headers: { 'Content-Type': file.type }, body: file, signal: controller.current.signal,
      });
      if (!mounted.current) return;
      await onConfirmed(upload);
      reservation = null;
      setRegistration(null);
      setFile(null);
      if (fileInput.current) fileInput.current.value = '';
      setMessage('File uploaded and scanned.');
    } catch (error) {
      if (!mounted.current) return;
      setMessage(error instanceof DOMException && error.name === 'AbortError'
        ? 'Upload cancelled. Retry the same file or remove the reservation.'
        : reservation ? `${error instanceof Error ? error.message : 'Upload failed'}. Retry the same file or remove the reservation.` : 'Upload registration was not confirmed. Reload the case before trying again; a reservation may have been created.');
      if (!reservation) { try { await onVersionChange(); } catch { /* The parent will require a reload. */ } }
    } finally {
      controller.current = null;
      if (mounted.current) { setCanCancel(false); setWorking(false); onLockChange(!!reservation); }
    }
  }

  async function discard() {
    if (!registration || working) return;
    setWorking(true);
    let retained = true;
    try {
      const response = await request(`/cases/${caseId}/uploads/${registration.uploadId}`, { method: 'DELETE' });
      const result: { cleanupPending?: boolean } = await response.json();
      if (!mounted.current) return;
      retained = false;
      setRegistration(null);
      setFile(null);
      if (fileInput.current) fileInput.current.value = '';
      await onVersionChange();
      setMessage(result.cleanupPending ? 'Reservation removed; storage cleanup needs administrator attention.' : 'Upload reservation removed.');
    } catch (error) {
      if (!mounted.current) return;
      setMessage(error instanceof Error ? error.message : 'Could not remove the upload reservation.');
    } finally { if (mounted.current) { setWorking(false); onLockChange(retained); } }
  }

  return <div>
    <label>{kind === 'DCR_CERTIFICATE' ? 'DCR certificate' : 'Installation photo'}
      <input ref={fileInput} type="file" disabled={working || !!registration} accept={kind === 'DCR_CERTIFICATE' ? 'image/jpeg,image/png,image/webp,application/pdf' : 'image/jpeg,image/png,image/webp'} onChange={event => { setFile(event.target.files?.[0] || null); setMessage(''); }} />
    </label>
    {file && <p>{file.name}</p>}
    <button type="button" className="secondary" disabled={!file || working} onClick={() => void send()}>{registration ? 'Retry upload' : 'Upload file'}</button>
    {working && canCancel && <button type="button" className="secondary" onClick={() => controller.current?.abort()}>Cancel upload</button>}
    {registration && !working && <button type="button" className="secondary" onClick={() => void discard()}>Remove reservation</button>}
    {message && <p role="status">{message}</p>}
  </div>;
}
