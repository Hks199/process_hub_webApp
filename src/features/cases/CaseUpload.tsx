import { useToast } from '../../components/Toast';
import { useEffect, useRef, useState } from 'react';
import { ApiError } from '../../services/http';
import { registrationResultUnknown, removalMessage, uploadContentType, validUpload, type UploadKind } from './uploadValidation';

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
  const showToast = useToast();
  const showError = (message:string) => { setMessage(message); showToast(message); };
  const [file, setFile] = useState<File | null>(null);
  const [registration, setRegistration] = useState<Upload | null>(null);
  const [working, setWorking] = useState(false);
  const [registrationUnknown, setRegistrationUnknown] = useState(false);
  const inFlight = useRef(false);
  const [canCancel, setCanCancel] = useState(false);
  const [message, setMessage] = useState('');
  const controller = useRef<AbortController | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; controller.current?.abort(); }; }, []);

  async function send() {
    if (!file || inFlight.current || registrationUnknown) return;
    const contentType = uploadContentType(file.type, file.name);
    if (!validUpload(kind, contentType, file.size)) {
      showError(kind === 'UNLOADING_VIDEO' ? 'Choose an MP4 or MOV video no larger than 50 MB.' : ['UNLOADED_MATERIAL_PHOTO','UNLOADED_SITE_PHOTO'].includes(kind) ? 'Choose a JPEG, PNG or WebP photo no larger than 10 MB.' : kind === 'INSTALLATION_PHOTO' ? 'Choose a JPEG, PNG or WebP photo no larger than 10 MB.' : 'Choose a JPEG, PNG, WebP or PDF file no larger than 10 MB.');
      return;
    }
    inFlight.current = true;
    let reservation = registration;
    onLockChange(true);
    setWorking(true);
    setMessage('Uploading file...');
    try {
      let upload = reservation;
      if (!upload) {
        const response = await request(`/cases/${caseId}/uploads`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ kind, contentType, ...(kind === 'INSTALLATION_PHOTO' ? { category } : {}) }),
        });
        const result: { uploadId: string; key: string } = await response.json();
        if (!mounted.current) return;
        upload = { ...result, kind, ...(kind === 'INSTALLATION_PHOTO' ? { category } : {}) };
        reservation = upload;
        setRegistration(upload);
      }
      controller.current = new AbortController();
      setCanCancel(true);
      await request(`/cases/${caseId}/uploads/${upload.uploadId}/content`, {
        method: 'PUT', headers: { 'Content-Type': contentType }, body: file, signal: controller.current.signal,
      });
      if (!mounted.current) return;
      await onConfirmed(upload);
      reservation = null;
      setRegistration(null);
      setFile(null);
      if (fileInput.current) fileInput.current.value = '';
      setMessage('File uploaded.');
    } catch (error) {
      if (!mounted.current) return;
      if (reservation) {
        showError(error instanceof DOMException && error.name === 'AbortError'
          ? 'Upload request cancelled; the server may still finish. Retry the same file or remove the reservation.'
          : `${error instanceof Error ? error.message : 'Upload failed'}. Retry the same file or remove the reservation.`);
      } else {
        const unknown = registrationResultUnknown(error instanceof ApiError ? error.status : undefined);
        setRegistrationUnknown(unknown);
        showError(unknown
          ? 'Upload registration was not confirmed. A reservation may have been created but may not appear in pending uploads. Close and reopen the case before trying again.'
          : error instanceof Error ? error.message : 'Upload registration failed.');
        try { await onVersionChange(); } catch { /* The parent will require a reload. */ }
      }
    } finally {
      controller.current = null;
      inFlight.current = false;
      if (mounted.current) { setCanCancel(false); setWorking(false); onLockChange(!!reservation); }
    }
  }

  async function discard() {
    if (!registration || inFlight.current) return;
    inFlight.current = true;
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
      try { await onVersionChange(); setMessage(removalMessage(!!result.cleanupPending, true)); }
      catch { setMessage(removalMessage(!!result.cleanupPending, false)); }
    } catch (error) {
      if (!mounted.current) return;
      if (error instanceof ApiError && error.status === 404) {
        retained = false; setRegistration(null); setFile(null);
        if (fileInput.current) fileInput.current.value = '';
        try { await onVersionChange(); } catch { /* Require a case reload. */ }
        showError('The reservation is no longer available. Its removal and storage cleanup could not be confirmed; close and reopen the case or contact an administrator.');
      } else showError(error instanceof Error ? error.message : 'Could not remove the upload reservation.');
    } finally { inFlight.current = false; if (mounted.current) { setWorking(false); onLockChange(retained); } }
  }

  return <div>
    <label>{kind === 'UNLOADED_MATERIAL_PHOTO' ? 'Material photograph (required)' : kind === 'UNLOADED_SITE_PHOTO' ? 'Site photograph (required)' : kind === 'UNLOADING_VIDEO' ? 'Unloading video (required)' : kind === 'PANEL_SERIAL_PROOF' ? 'Panel serial number file (required)' : kind === 'INVERTER_SERIAL_PROOF' ? 'Inverter serial number file (required)' : kind === 'DISBURSEMENT_PROOF' ? 'Disbursement proof (required)' : kind === 'NAME_CHANGE_PROOF' ? 'Name change proof (required)' : kind === 'NAME_REQUESTED_DOCUMENT' ? 'Requested document (required)' : kind === 'LOGIN_CERTIFICATE' ? 'Login certificate' : kind === 'DCR_CERTIFICATE' ? 'DCR certificate (required)' : kind === 'VENDOR_INVOICE' ? 'Vendor invoice (required)' : kind === 'METER_PAYMENT_RECEIPT' ? 'Meter payment receipt (required)' : 'Installation photo'}
      <input ref={fileInput} type="file" disabled={working || !!registration || registrationUnknown} accept={kind === 'UNLOADING_VIDEO' ? 'video/mp4,video/quicktime' : ['INSTALLATION_PHOTO','UNLOADED_MATERIAL_PHOTO','UNLOADED_SITE_PHOTO'].includes(kind) ? 'image/jpeg,image/png,image/webp' : 'image/jpeg,image/png,image/webp,application/pdf'} onChange={event => { setFile(event.target.files?.[0] || null); setMessage(''); }} />
    </label>
    {file && <p>{file.name}</p>}
    <button type="button" className="secondary" disabled={!file || working || registrationUnknown} onClick={() => void send()}>{registration ? 'Retry upload' : 'Upload file'}</button>
    {working && canCancel && <button type="button" className="secondary" onClick={() => controller.current?.abort()}>Cancel upload</button>}
    {registration && !working && <button type="button" className="secondary" onClick={() => void discard()}>Remove reservation</button>}
    {message && <p role="status">{message}</p>}
  </div>;
}
