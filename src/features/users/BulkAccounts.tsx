import React, { useState } from 'react';

type Row = { row: number; name: string; email: string; role: string; userId: string; errors: string[] };
type Preview = { sha256: string; rows: Row[] };
type Result = { created: number; results: { row: number; status: string; errors: string[] }[] };
type Props = { busy: boolean; download: (path: string, name: string) => Promise<void>; binaryRequest: (path: string, method: string, body: Blob, type: string, extra?: Record<string,string>) => Promise<unknown>; run: (fn: () => Promise<void>) => Promise<void>; onCreated: () => Promise<void> };
const xlsx = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export function BulkAccounts({ busy, download, binaryRequest, run, onCreated }: Props) {
  const [file, setFile] = useState<File | null>(null), [preview, setPreview] = useState<Preview | null>(null), [result, setResult] = useState<Result | null>(null);
  const ready = preview?.rows.filter(row => !row.errors.length).length || 0;
  return <section className="team-create bulk-accounts"><div className="team-heading"><div><span className="team-kicker">SAVE TIME</span><h2>Bulk create CP &amp; RM accounts</h2><p>Download the template, add your team, then preview before creating their accounts.</p></div><span className="team-plus" aria-hidden="true">↗</span></div>
    <div className="bulk-steps"><span><b>1</b> Download template</span><span><b>2</b> Fill account details</span><span><b>3</b> Preview &amp; create</span></div>
    <p>Name, email, role (CP or RM), user ID and temporary password are required. Mobile is optional. Up to 100 accounts per workbook. Passwords must be at least 12 characters and no more than 72 UTF-8 bytes.</p>
    <p className="bulk-note">The user ID and password in your spreadsheet are the login credentials. Keep the spreadsheet private and share credentials securely. Aadhaar, PAN and documents can be added to individual accounts afterwards.</p>
    <div className="bulk-actions"><button className="secondary" disabled={busy} onClick={() => void run(() => download('/users/bulk-template', 'cp-rm-accounts.xlsx'))}>Download blank Excel template</button><label className="bulk-file">Choose filled workbook<input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={event => { setFile(event.target.files?.[0] || null); setPreview(null); setResult(null); }}/></label><button disabled={!file || busy} onClick={() => void run(async () => { if (!file) return; if (file.size > 2 * 1024 * 1024) throw new Error('Workbook must be no larger than 2 MB'); setPreview(await binaryRequest('/users/bulk-preview', 'POST', file, xlsx) as Preview); setResult(null); })}>Preview accounts</button></div>
    {file && <p>Selected: <strong>{file.name}</strong></p>}
    {preview && <><p><strong>{ready} ready</strong> · {preview.rows.length - ready} need attention</p><div className="table bulk-table"><table><thead><tr><th>Row</th><th>Name</th><th>Role</th><th>User ID</th><th>Email</th><th>Review</th></tr></thead><tbody>{preview.rows.map(row => <tr key={row.row}><td>{row.row}</td><td>{row.name}</td><td>{row.role}</td><td>{row.userId}</td><td>{row.email}</td><td>{row.errors.length ? row.errors.join('; ') : 'Ready'}</td></tr>)}</tbody></table></div><button disabled={busy || !ready} onClick={() => void run(async () => { if (!file || !window.confirm(`Create ${ready} ready account(s)? Rows with errors will be skipped.`)) return; const outcome = await binaryRequest('/users/bulk-create', 'POST', file, xlsx, { 'x-workbook-sha256': preview.sha256 }) as Result; setResult(outcome); setPreview(null); setFile(null); await onCreated(); })}>Create {ready} account{ready === 1 ? '' : 's'}</button><button className="secondary" onClick={() => setPreview(null)}>Close preview</button></>}
    {result && <div role="status"><p><strong>{result.created} accounts created.</strong> {result.results.length - result.created} rows skipped or failed.</p>{result.results.filter(row => row.status !== 'CREATED').map(row => <p key={row.row}>Row {row.row}: {row.errors.join('; ')}</p>)}</div>}
  </section>;
}
