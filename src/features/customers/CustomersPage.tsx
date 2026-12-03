import { useEffect, useState } from 'react';
import type { Customer } from '../../types/domain';
import { label } from '../../utils/format';
import { validateCustomer } from './validation';

type ImportJob = { _id: string; status: string; createdAt: string; imported: number; duplicate: number; invalid: number };
type Preview = { sha256: string; rows: { row: number; customer: Record<string, string>; documentTypes: string[]; errors: string[]; duplicate: boolean }[] };
type ImportResult = { row: number; status: string; errors?: string[] };
type Props = {
  busy: boolean;
  api: (path: string, options?: RequestInit) => Promise<unknown>;
  binaryRequest: (path: string, method: string, body: Blob, contentType: string, extra?: Record<string, string>) => Promise<unknown>;
  download: (path: string, name: string) => Promise<void>;
  run: (fn: () => Promise<void>) => Promise<void>;
  onCreated: (caseId?: string, showCases?: boolean) => Promise<void>;
};
const xlsx = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export function CustomersPage({ busy, api, binaryRequest, download, run, onCreated }: Props) {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [district, setDistrict] = useState('');
  const [address, setAddress] = useState('');
  const [capacity, setCapacity] = useState('');
  const [search, setSearch] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [workbook, setWorkbook] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [message, setMessage] = useState('');
  const [jobs, setJobs] = useState<ImportJob[]>([]);
  const [outcomes, setOutcomes] = useState<ImportResult[]>([]);

  useEffect(() => {
    let active = true;
    void api('/imports/customers/jobs').then(value => { if (active) setJobs(value as ImportJob[]); }).catch(() => { if (active) setMessage('Unable to load import history.'); });
    return () => { active = false; };
  }, [api]);

  return <>
    <section><h2>Create a Process Hub customer</h2><p>Add a customer directly to the Process Hub database.</p>
      <div className="form-grid"><label>Customer name<input value={name} onChange={event => setName(event.target.value)} /></label><label>Mobile number<input type="tel" value={mobile} onChange={event => setMobile(event.target.value)} /></label><label>District<input value={district} onChange={event => setDistrict(event.target.value)} /></label><label>Site address<input value={address} onChange={event => setAddress(event.target.value)} /></label><label>Capacity (kW)<input type="number" min="0.001" step="any" value={capacity} onChange={event => setCapacity(event.target.value)} /></label></div>
      <button disabled={busy || !name.trim() || !mobile.trim()} onClick={() => void run(async () => {
        const validation = validateCustomer(name, mobile, district, address, capacity);
        if (validation) throw new Error(validation);
        const result = await api('/process-customers', { method: 'POST', body: JSON.stringify({ customerName: name, mobileNumber: mobile, district, siteAddress: address, ...(capacity ? { requiredCapacityKW: Number(capacity) } : {}) }) }) as { caseId: string };
        await onCreated(result.caseId);
      })}>Create customer</button>
    </section>
    <section><h2>Import customers from Excel</h2><button className="secondary" onClick={() => void run(() => download('/imports/customers/template', 'process-hub-customers.xlsx'))}>Download template</button>
      <p>Choose a workbook to preview its customers and document types. Confirming creates separate Process Hub customers; duplicate names and mobile numbers are skipped.</p>
      <label>Workbook (.xlsx)<input type="file" disabled={busy} accept={`.xlsx,${xlsx}`} onChange={event => { setWorkbook(event.target.files?.[0] || null); setPreview(null); setMessage(''); setOutcomes([]); }} /></label>
      <button className="secondary" disabled={!workbook || busy} onClick={() => void run(async () => { if (!workbook) return; if (workbook.size > 2 * 1024 * 1024) throw new Error('Workbook must be no larger than 2 MB'); setPreview(await binaryRequest('/imports/customers/preview', 'POST', workbook, xlsx) as Preview); })}>Preview workbook</button>
      {preview && <><p>{preview.rows.length} rows found. Review errors and duplicates before importing.</p><div className="table">{preview.rows.map(row => <div className="list-row" key={row.row}><span>Row {row.row}: {row.customer.customerName || 'Missing name'}<small>{row.customer.mobileNumber} / {row.documentTypes.length ? row.documentTypes.map(label).join(', ') : 'No documents'}</small></span><span>{row.errors.length ? row.errors.join('; ') : row.duplicate ? 'Duplicate - skipped' : 'Ready'}</span></div>)}</div>
        <button disabled={busy || !preview.rows.some(row => !row.duplicate && !row.errors.length)} onClick={() => void run(async () => { if (!workbook || !window.confirm('Import the ready rows from this workbook?')) return; const result = await binaryRequest('/imports/customers/confirm', 'POST', workbook, xlsx, { 'x-workbook-sha256': preview.sha256 }) as { imported: number; duplicate: number; invalid: number; results: ImportResult[] }; setMessage(`${result.imported} imported; ${result.duplicate} duplicates; ${result.invalid} invalid.`); setOutcomes(result.results); setPreview(null); setJobs(await api('/imports/customers/jobs') as ImportJob[]); await onCreated(); })}>Confirm import</button></>}
      {message && <p role="status">{message}</p>}
      {outcomes.length>0&&<div><h3>Import results</h3>{outcomes.map(result=><div className="list-row" key={result.row}><span>Row {result.row}</span><span>{label(result.status)}{result.errors?.length?`: ${result.errors.join('; ')}`:''}</span></div>)}</div>}
    </section>
    <section><div className="section-head"><div><h2>Import history</h2><p>Recent imports available to your account.</p></div><button className="secondary" onClick={() => void run(async () => setJobs(await api('/imports/customers/jobs') as ImportJob[]))}>Refresh</button></div>
      {jobs.length === 0 ? <p>No imports available.</p> : jobs.map(job => <div className="list-row" key={job._id}><span><b>{label(job.status)}</b><small>{new Date(job.createdAt).toLocaleString()} / {job.imported} imported / {job.duplicate} duplicates / {job.invalid} invalid</small></span>{(job.invalid > 0 || job.duplicate > 0) && <button className="secondary" onClick={() => void run(() => download(`/imports/customers/jobs/${job._id}/errors.csv`, 'import-errors.csv'))}>Download errors</button>}</div>)}
    </section>
    <section><h2>Find an existing customer</h2><p>Search the read-only management customer source and start a Process Hub case. Results are limited to 50 customers; new customers are created in Process Hub.</p><div className="inline"><label>Customer name or code<input value={search} onChange={event => setSearch(event.target.value)} /></label><button onClick={() => void run(async () => setCustomers(await api(`/customers?q=${encodeURIComponent(search)}`) as Customer[]))}>Search</button></div>
      {customers.map(customer => <div className="list-row" key={customer._id}><div><b>{customer.customerName}</b><small>{customer.customerCode} · {customer.mobileNumber}</small></div><button className="secondary" onClick={() => void run(async () => { await api('/cases', { method: 'POST', body: JSON.stringify({ customerId: customer._id }) }); await onCreated(undefined, true); })}>Create case</button></div>)}
    </section>
  </>;
}
