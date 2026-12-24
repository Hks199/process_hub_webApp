import { ErrorToast } from '../../components/Toast';
import indiaLocations from './indiaLocations.json';
import { CustomerTeamSelect } from './CustomerTeamSelect';
import { useEffect, useState } from 'react';
import { ImportHistory } from './ImportHistory';
import type { Customer, Person } from '../../types/domain';
import { label } from '../../utils/format';
import { validateCustomer } from './validation';
import { customerDocumentFields } from './templateFields';
import { validUpload } from '../cases/uploadValidation';

type Preview = { sha256: string; rows: { row: number; customer: Record<string, string>; documentTypes: string[]; errors: string[]; duplicate: boolean }[] };
type CustomerSearchResult = Customer & { customerSource: 'MANAGEMENT' | 'PROCESS'; caseId: string | null };
type ImportResult = { row: number; status: string; errors?: string[] };
type Props = {
  busy: boolean;
  people: Person[];
  api: (path: string, options?: RequestInit) => Promise<unknown>;
  binaryRequest: (path: string, method: string, body: Blob, contentType: string, extra?: Record<string, string>) => Promise<unknown>;
  download: (path: string, name: string) => Promise<void>;
  run: (fn: () => Promise<void>) => Promise<void>;
  onCreated: (caseId?: string, showCases?: boolean) => Promise<void>;
};
const xlsx = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

export function CustomersPage({ busy, people, api, binaryRequest, download, run, onCreated }: Props) {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [district, setDistrict] = useState('');
  const [address, setAddress] = useState('');
  const [capacity, setCapacity] = useState('');
  const [state, setState] = useState('');
  const [email, setEmail] = useState('');
  const [remark, setRemark] = useState('');
  const [paymentMode, setPaymentMode] = useState('');
  const [systemType,setSystemType]=useState(''),[phase,setPhase]=useState(''),[category,setCategory]=useState('');
  const [panelBrand,setPanelBrand]=useState(''),[panelQuantity,setPanelQuantity]=useState(''),[panelCapacity,setPanelCapacity]=useState(''),[panelTechnology,setPanelTechnology]=useState(''),[rate,setRate]=useState(''),[batteryInverter,setBatteryInverter]=useState(''),[directInverter,setDirectInverter]=useState('');
  const [partner, setPartner] = useState(''), [manager, setManager] = useState('');
  const [documents, setDocuments] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<Record<string, File | null>>({});
  const [search, setSearch] = useState('');
  const [customers, setCustomers] = useState<CustomerSearchResult[]>([]);
  const [searched, setSearched] = useState(false);
  const [workbook, setWorkbook] = useState<File | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [message, setMessage] = useState('');
  const [historyRevision, setHistoryRevision] = useState(0);
  const [outcomes, setOutcomes] = useState<ImportResult[]>([]);
  const [panelOptions,setPanelOptions]=useState<{category:string;label:string}[]>([]);
  const [panelOptionsError,setPanelOptionsError]=useState('');
  useEffect(()=>{let active=true;void Promise.all(['PANEL_BRAND','PANEL_CAPACITY','PANEL_TYPE'].map(category=>api(`/master-data?category=${category}`))).then(result=>{if(active){setPanelOptions(result.flat() as {category:string;label:string}[]);setPanelOptionsError('')}}).catch(()=>{if(active)setPanelOptionsError('Unable to load panel options. Refresh the page or contact an administrator.')});return()=>{active=false}},[]);
  const options=(category:string)=>[...new Set(panelOptions.filter(item=>item.category===category).map(item=>item.label))];

  return <div className="customer-workspace">
    <div className="customer-hero"><div><span className="customer-kicker">CUSTOMERS &amp; CASES</span><h2>Every journey starts here.</h2><p>Add a customer, import a workbook or find an existing record.</p></div><nav aria-label="Customer page sections"><a href="#customer-create">Create customer</a><a href="#customer-import">Import Excel</a><a href="#customer-history">Import history</a><a href="#customer-find">Find customer</a></nav></div>
    <section id="customer-create" className="customer-panel customer-create"><div className="customer-section-head"><div><span className="customer-kicker">NEW CUSTOMER</span><h2>Create a Process Hub customer</h2><p>Add a customer directly to the Process Hub database.</p></div><span className="customer-step" aria-hidden="true">01</span></div>
      <h3 className="customer-subheading">Customer details</h3><p className="customer-hint">Name and mobile number are required. Add other details if available.</p>
      <div className="customer-details-grid"><label className="customer-field-required">Customer name<input required autoComplete="name" placeholder="Enter full name" value={name} onChange={event => setName(event.target.value)} /></label><label className="customer-field-required">Mobile number<input required autoComplete="tel" type="tel" placeholder="Enter mobile number" value={mobile} onChange={event => setMobile(event.target.value)} /></label><label>Email address<input type="email" autoComplete="email" placeholder="name@example.com" maxLength={254} value={email} onChange={event => setEmail(event.target.value)} /></label><label>State<select value={state} onChange={event => {setState(event.target.value);setDistrict('')}}><option value="">Select state or union territory</option>{indiaLocations.map(location=><option key={location.state} value={location.state}>{location.state}</option>)}</select></label><label>District<select value={district} disabled={!state} onChange={event => setDistrict(event.target.value)}><option value="">{state?'Select district':'Select state first'}</option>{(indiaLocations.find(location=>location.state===state)?.districts||[]).map(name=><option key={name} value={name}>{name}</option>)}</select></label><label>Payment mode<select value={paymentMode} onChange={event=>setPaymentMode(event.target.value)}><option value="">Not specified</option><option value="Cash">Cash</option><option value="Bank Loan">Bank Loan</option></select></label><label>Capacity (kW)<input type="number" min="0.001" step="any" placeholder="e.g. 3" value={capacity} onChange={event => setCapacity(event.target.value)} /></label><label className="customer-field-wide">Site address<input placeholder="Enter installation address" value={address} onChange={event => setAddress(event.target.value)} /></label><label className="customer-field-wide">Remark<input maxLength={1000} placeholder="Add a note (optional)" value={remark} onChange={event => setRemark(event.target.value)} /></label></div>
      <h3 className="customer-subheading">Solar equipment</h3>{<ErrorToast message={panelOptionsError}/> }<p className="customer-hint">Panel options are managed by MD in Master data.</p><p className="customer-hint">Optional: add the panel and inverter details available now.</p><div className="customer-details-grid"><label>Panel brand<select value={panelBrand} onChange={e=>setPanelBrand(e.target.value)}><option value="">Select (optional)</option>{options('PANEL_BRAND').map(value=><option key={value} value={value}>{value}</option>)}</select></label><label>Panel quantity<input type="number" min="1" step="1" value={panelQuantity} onChange={e=>setPanelQuantity(e.target.value)} placeholder="Number of panels"/></label><label>Panel capacity<select value={panelCapacity} onChange={e=>setPanelCapacity(e.target.value)}><option value="">Select (optional)</option>{options('PANEL_CAPACITY').map(value=><option key={value} value={value}>{value}</option>)}</select></label><label>Panel type<select value={panelTechnology} onChange={e=>setPanelTechnology(e.target.value)}><option value="">Select (optional)</option>{options('PANEL_TYPE').map(value=><option key={value} value={value}>{value}</option>)}</select></label><label>System type<input value={systemType} maxLength={120} onChange={e=>setSystemType(e.target.value)} placeholder="e.g. On-Grid Rooftop"/></label><label>Phase<input value={phase} maxLength={120} onChange={e=>setPhase(e.target.value)} placeholder="e.g. Single phase"/></label><label>Customer category<input value={category} maxLength={120} onChange={e=>setCategory(e.target.value)} placeholder="e.g. Residential"/></label><label>System price including GST (Rate)<input type="number" min="0.01" step="0.01" value={rate} onChange={e=>setRate(e.target.value)} placeholder="Total price in rupees"/></label><label>Battery inverter<select value={batteryInverter} onChange={e=>setBatteryInverter(e.target.value)}><option value="">Not specified</option><option>Yes</option><option>No</option></select></label><label>Rhino Solar Direct inverter<select value={directInverter} onChange={e=>setDirectInverter(e.target.value)}><option value="">Not specified</option><option>Yes</option><option>No</option></select></label></div>
      <div className="customer-assignment"><div><span className="customer-kicker">TEAM CONNECTIONS</span><h3>Assign a team</h3><p>Optional: choose the Channel Partner and Relationship Manager responsible for this customer.</p></div><div className="customer-assignment-grid"><CustomerTeamSelect title="Channel Partner" role="CP" people={people} value={partner} onChange={setPartner} disabled={busy}/><CustomerTeamSelect title="Relationship Manager" role="RM" people={people} value={manager} onChange={setManager} disabled={busy}/></div></div>
      <details className="customer-documents"><summary><span><strong>Customer documents</strong><small>Optional ? add a Drive link or upload a file</small></span><span className="customer-optional">OPTIONAL</span></summary><p>Add available documents now. They will need review after the case is created.</p>
      <div className="customer-document-grid">{customerDocumentFields.map(([type, title]) => <div className="customer-document-card" key={type}><label>{title} Google Drive link<input type="url" disabled={!!files[type]} value={documents[type] || ''} placeholder="https://drive.google.com/..." onChange={event => setDocuments(previous => ({ ...previous, [type]: event.target.value }))} /></label><label>Or select {title} file<input type="file" disabled={!!documents[type]?.trim()} accept="image/jpeg,image/png,image/webp,application/pdf" onChange={event => setFiles(previous => ({ ...previous, [type]: event.target.files?.[0] || null }))} /></label></div>)}</div></details>
      <div className="customer-create-footer"><p>You can add or update documents later from the customer?s case.</p><button disabled={busy || !name.trim() || !mobile.trim()} onClick={() => void run(async () => {
        const validation = validateCustomer(name, mobile, district, address, capacity);
        if (validation) throw new Error(validation);
        for (const file of Object.values(files)) if (file && !validUpload('DCR_CERTIFICATE', file.type, file.size)) throw new Error('Choose JPEG, PNG, WebP or PDF files no larger than 10 MB.');
        const result = await api('/process-customers', { method: 'POST', body: JSON.stringify({ customerName: name, mobileNumber: mobile, district, siteAddress: address, state, email, remark, paymentMode, systemType, phase, category, panelBrand, panelQuantity, panelCapacity, panelTechnology, rate, batteryInverter, directInverter, ...(partner ? {assignedCP:partner} : {}), ...(manager ? {assignedRM:manager} : {}), documents: customerDocumentFields.flatMap(([documentType]) => documents[documentType]?.trim() ? [{ documentType, url: documents[documentType].trim() }] : []), ...(capacity ? { requiredCapacityKW: Number(capacity) } : {}) }) }) as { caseId: string };
        const failed: string[] = [];
        for (const [type, title] of customerDocumentFields) { const file=files[type]; if (!file) continue; try { await binaryRequest(`/cases/${result.caseId}/documents/${type}/content`, 'PUT', file, file.type); } catch (error) { failed.push(`${title}: ${error instanceof Error ? error.message : 'Upload failed'}`); } }
        await onCreated(result.caseId);
        if (failed.length) throw new Error(`Customer created, but these files were not confirmed: ${failed.join(', ')}. Add them from the case documents section.`);
      })}>Create customer</button></div>
    </section>
    <section id="customer-import" className="customer-panel customer-import"><div className="customer-section-head"><div><span className="customer-kicker">BULK ADD</span><h2>Import customers from Excel</h2><p>Bring multiple customer records into your workspace.</p></div><button className="secondary" onClick={() => void run(() => download('/imports/customers/template', 'process-hub-customers.xlsx'))}>Download template</button></div>
      <p>Enter the account email for each Channel Partner or Relationship Manager you want to assign. Document columns accept Google Drive links; files can be uploaded from the case after import. Preview checks each row before confirmation. Duplicate names and mobile numbers are skipped. Imported cases start at Admin Review.</p>
      <div className="customer-upload"><label>Workbook (.xlsx)<input type="file" disabled={busy} accept={`.xlsx,${xlsx}`} onChange={event => { setWorkbook(event.target.files?.[0] || null); setPreview(null); setMessage(''); setOutcomes([]); }} /></label>
      <button className="secondary" disabled={!workbook || busy} onClick={() => void run(async () => { if (!workbook) return; if (workbook.size > 2 * 1024 * 1024) throw new Error('Workbook must be no larger than 2 MB'); setPreview(await binaryRequest('/imports/customers/preview', 'POST', workbook, xlsx) as Preview); })}>Preview workbook</button></div>
      {preview && <><div className="workbook-preview-heading"><p>{preview.rows.length} rows found. Review errors and duplicates before importing.</p><button type="button" className="secondary" disabled={busy} onClick={()=>setPreview(null)}>Close preview</button></div><div className="table">{preview.rows.map(row => <div className="list-row" key={row.row}><span>Row {row.row}: {row.customer.customerName || 'Missing name'}<small>{row.customer.mobileNumber} / {row.documentTypes.length ? row.documentTypes.map(label).join(', ') : 'No documents'}</small></span><span>{row.errors.length ? row.errors.join('; ') : row.duplicate ? 'Duplicate - skipped' : 'Ready'}</span></div>)}</div>
        <button disabled={busy || !preview.rows.some(row => !row.duplicate && !row.errors.length)} onClick={() => void run(async () => { if (!workbook || !window.confirm('Import the ready rows from this workbook?')) return; const result = await binaryRequest('/imports/customers/confirm', 'POST', workbook, xlsx, { 'x-workbook-sha256': preview.sha256 }) as { imported: number; duplicate: number; invalid: number; results: ImportResult[] }; setMessage(`${result.imported} imported; ${result.duplicate} duplicates; ${result.invalid} invalid.`); setOutcomes(result.results); setPreview(null); setHistoryRevision(old => old + 1); await onCreated(); })}>Confirm import</button></>}
      {message && <p role="status">{message}</p>}
      {outcomes.length>0&&<div><h3>Import results</h3>{outcomes.map(result=><div className="list-row" key={result.row}><span>Row {result.row}</span><span>{label(result.status)}{result.errors?.length?`: ${result.errors.join('; ')}`:''}</span></div>)}</div>}
    </section>
    <div id="customer-history" className="customer-history"><ImportHistory api={api} download={download} busy={busy} run={run} revision={historyRevision} /></div>
    <section id="customer-find" className="customer-panel customer-find"><div className="customer-section-head"><div><span className="customer-kicker">EXISTING RECORDS</span><h2>Find an existing customer</h2></div></div><p>Search Process Hub and management customers by name, code or mobile number. Up to 50 matches are shown.</p><form className="inline" onSubmit={event => { event.preventDefault(); void run(async () => { setCustomers([]); setSearched(false); const results = await api(`/customers?q=${encodeURIComponent(search.trim())}`) as CustomerSearchResult[]; setCustomers(results); setSearched(true); }); }}><label>Customer name, code or mobile<input placeholder="Search by name, code or mobile number" value={search} disabled={busy} onChange={event => { setSearch(event.target.value); setSearched(false); setCustomers([]); }} /></label><button disabled={busy}>Search</button></form>
      {searched && customers.length === 0 && <p role="status">No customers found. Try another name, code or mobile number.</p>}
      {searched && customers.length > 0 && <p role="status">{customers.length} {customers.length === 1 ? 'customer' : 'customers'} found{customers.length === 50 ? ' (showing the first 50 matches)' : ''}.</p>}
      {customers.map(customer => <div className="list-row customer-result" key={`${customer.customerSource}-${customer._id}`}><div><b>{customer.customerName}</b><small>{customer.customerCode || 'No code'} ? {customer.mobileNumber || 'No mobile'} ? {customer.customerSource === 'PROCESS' ? 'Process Hub' : 'Management'}</small></div>{customer.caseId ? <button className="secondary" disabled={busy} onClick={() => void run(() => onCreated(customer.caseId!))}>Open case</button> : customer.customerSource === 'MANAGEMENT' ? <button className="secondary" disabled={busy} onClick={() => void run(async () => { const item = await api('/cases', { method: 'POST', body: JSON.stringify({ customerId: customer._id }) }) as { _id: string }; await onCreated(item._id); })}>Create case</button> : <small>Case unavailable. Contact an administrator.</small>}</div>)}
    </section>
  </div>;
}
