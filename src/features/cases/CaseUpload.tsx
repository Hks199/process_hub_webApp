import { useRef, useState } from 'react';

type Upload = { uploadId: string; key: string; kind: string; category?: string };
type Props = {
  caseId: string;
  kind: 'INSTALLATION_PHOTO' | 'DCR_CERTIFICATE';
  category: string;
  request: (path: string, options?: RequestInit) => Promise<Response>;
  onConfirmed: (upload: Upload) => Promise<void>;
  onVersionChange: () => Promise<void>;
};

export function CaseUpload({ caseId, kind, category, request, onConfirmed, onVersionChange }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [registration, setRegistration] = useState<Upload | null>(null);
  const [working, setWorking] = useState(false);
  const [message, setMessage] = useState('');
  const controller = useRef<AbortController | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);

  async function send() {
    if (!file || working) return;
    const allowed = ['image/jpeg', 'image/png', 'image/webp', ...(kind === 'DCR_CERTIFICATE' ? ['application/pdf'] : [])];
    if (!allowed.includes(file.type) || file.size === 0 || file.size > 10 * 1024 * 1024) {
      setMessage('Choose a supported file between 1 byte and 10 MB.');
      return;
    }
    setWorking(true);
    setMessage('Uploading and scanning file…');
    try {
      let upload = registration;
      if (!upload) {
        const response = await request(`/cases/${caseId}/uploads`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind, contentType: file.type, ...(kind === 'INSTALLATION_PHOTO' ? { category } : {}) }),
        });
        const result: { uploadId: string; key: string } = await response.json();
        upload = { ...result, kind, ...(kind === 'INSTALLATION_PHOTO' ? { category } : {}) };
        setRegistration(upload);
        await onVersionChange();
      }
      controller.current = new AbortController();
      await request(`/cases/${caseId}/uploads/${upload.uploadId}/content`, {
        method: 'PUT', headers: { 'Content-Type': file.type }, body: file, signal: controller.current.signal,
      });
      await onConfirmed(upload);
      setRegistration(null);
      setFile(null);
      if (fileInput.current) fileInput.current.value = '';
      setMessage('File uploaded and scanned.');
    } catch (error) {
      setMessage(error instanceof DOMException && error.name === 'AbortError'
        ? 'Upload cancelled. Retry the same file or remove the reservation.'
        : `${error instanceof Error ? error.message : 'Upload failed'}. Retry the same file or remove the reservation.`);
    } finally {
      controller.current = null;
      setWorking(false);
    }
  }

  async function discard() {
    if (!registration || working) return;
    setWorking(true);
    try {
      const response = await request(`/cases/${caseId}/uploads/${registration.uploadId}`, { method: 'DELETE' });
      const result: { cleanupPending?: boolean } = await response.json();
      setRegistration(null);
      setFile(null);
      if (fileInput.current) fileInput.current.value = '';
      await onVersionChange();
      setMessage(result.cleanupPending ? 'Reservation removed; storage cleanup needs administrator attention.' : 'Upload reservation removed.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not remove the upload reservation.');
    } finally { setWorking(false); }
  }

  return <div>
    <label>{kind === 'DCR_CERTIFICATE' ? 'DCR certificate' : 'Installation photo'}
      <input ref={fileInput} type="file" disabled={working || !!registration} accept={kind === 'DCR_CERTIFICATE' ? 'image/jpeg,image/png,image/webp,application/pdf' : 'image/jpeg,image/png,image/webp'} onChange={event => { setFile(event.target.files?.[0] || null); setMessage(''); }} />
    </label>
    {file && <p>{file.name}</p>}
    <button type="button" className="secondary" disabled={!file || working} onClick={() => void send()}>{registration ? 'Retry upload' : 'Upload file'}</button>
    {working && controller.current && <button type="button" className="secondary" onClick={() => controller.current?.abort()}>Cancel upload</button>}
    {registration && !working && <button type="button" className="secondary" onClick={() => void discard()}>Remove reservation</button>}
    {message && <p role="status">{message}</p>}
  </div>;
}
