import { useEffect, useState } from 'react';
import { presetCaseDates, validateCaseDates, type CaseDateRange } from './dateFilter';
import { stageCounts } from './stages';
﻿import type { Case } from '../../types/domain';
import { label } from '../../utils/format';

type Props = {
  dateRange:CaseDateRange; onDateRange:(range:CaseDateRange)=>void;
  cases: Case[]; search: string; stage: string; page: number; hasMore: boolean; busy: boolean;
  onSearch: (value: string) => void; onStage: (value: string) => void; onRefresh: () => void;
  onPrevious: () => void; onNext: () => void; onOpen: (id: string) => void;
};

export function CaseList({ dateRange, onDateRange, cases, search, stage, page, hasMore, busy, onSearch, onStage, onRefresh, onPrevious, onNext, onOpen }: Props) {
  const [draft,setDraft]=useState(dateRange); const [dateError,setDateError]=useState('');
  useEffect(()=>{setDraft(dateRange)},[dateRange]);
  const query = search.trim().toLowerCase();
  const filtered = cases.filter(item => (!query || [item.customer?.customerName, item.customer?.customerCode, item.customer?.mobileNumber]
    .some(value => value?.toLowerCase().includes(query))) && (stage === 'ALL' || item.status === stage));
  const stages = stageCounts(cases);
  const filtersActive = !!search || stage !== 'ALL';
  return <div className="cases-workspace">
    <div className="cases-hero"><div><span className="cases-kicker">CASE MANAGEMENT</span><h2>Keep every case moving.</h2><p>Review your customer cases and track progress across the workflow.</p><a href="#case-stages">Explore workflow stages <span aria-hidden="true">?</span></a></div><div className="cases-hero-stats"><div><strong>{cases.length}</strong><span>Cases on this page</span></div><div><strong>{stages.filter(item=>item.count>0).length}</strong><span>Stages with cases</span></div></div></div>
    <section className="case-date-section"><div className="section-head"><div><span className="cases-label">DATE RANGE</span><h2>Case creation date</h2><p>Filter all visible cases by their creation date (UTC), before pagination.</p></div></div><div className="case-date-presets">{([['all','All dates'],['today','Today'],['week','Last 7 days'],['month','Last 30 days']] as const).map(([key,title])=><button key={key} type="button" className="secondary" disabled={busy} onClick={()=>{setDateError('');onDateRange(presetCaseDates(key))}}>{title}</button>)}</div><div className="case-date-inputs"><label>From date<input type="date" value={draft.from} onChange={e=>setDraft(old=>({...old,from:e.target.value}))}/></label><label>To date<input type="date" value={draft.to} onChange={e=>setDraft(old=>({...old,to:e.target.value}))}/></label><button className="secondary" disabled={busy} onClick={()=>{const error=validateCaseDates(draft);setDateError(error||'');if(!error)onDateRange(draft)}}>Apply dates</button></div>{dateError&&<p role="alert">{dateError}</p>}<p className="case-date-active">{dateRange.from||dateRange.to?`Showing cases created ${dateRange.from || 'any time'} through ${dateRange.to || 'now'} (UTC).`:'Showing cases from all creation dates.'}</p></section>
    <section id="case-list" className="pipeline-section">
      <div className="section-head pipeline-heading"><div><span className="pipeline-kicker">CASE MANAGEMENT</span><h2>Customer cases</h2><p>Open a case to review its details and available actions.</p></div><button className="secondary" onClick={onRefresh} disabled={busy}>Refresh</button></div>
      <div className="case-filters"><label>Search this page<input type="search" placeholder="Name, customer code or phone" value={search} onChange={event => onSearch(event.target.value)} /></label><label>Stage<select value={stage} onChange={event => onStage(event.target.value)}><option value="ALL">All stages</option>{stages.map(({status}) => <option key={status} value={status}>{label(status)}</option>)}</select></label><button className="secondary pipeline-clear" disabled={busy || !filtersActive} onClick={() => {onSearch('');onStage('ALL')}}>Clear filters</button></div>
      <div className="pipeline-results" role="status"><strong>{filtered.length} {filtered.length === 1 ? 'case' : 'cases'}</strong><span>shown on page {page + 1} · Search and stage filters apply to this page only.</span></div>
      {filtered.length > 0 ? <div className="table pipeline-table"><table><thead><tr><th scope="col">Customer</th><th scope="col">Contact</th><th scope="col">Current stage</th><th scope="col">Admin executive (AE)</th><th scope="col"><span className="visually-hidden">Action</span></th></tr></thead><tbody>{filtered.map(item => <tr key={item._id}><td data-label="Customer"><div className="case-person"><span className="case-person-avatar" aria-hidden="true">{(item.customer?.customerName || 'C').trim().slice(0,1).toUpperCase()}</span><div><strong>{item.customer?.customerName || 'Customer'}</strong><small>{item.customer?.customerCode || 'Code unavailable'}</small></div></div></td><td data-label="Contact">{item.customer?.mobileNumber || '—'}</td><td data-label="Current stage"><span className="pipeline-stage">{label(item.status)}</span></td><td data-label="Admin executive (AE)">{item.assignedAE?.name || 'Unassigned'}</td><td className="pipeline-action"><button className="secondary" disabled={busy} aria-label={`Open ${item.customer?.customerName || 'customer'} case`} onClick={() => onOpen(item._id)}>View case</button></td></tr>)}</tbody></table></div> : <div className="pipeline-empty"><strong>{busy ? 'Loading cases…' : cases.length ? 'No matching cases on this page' : 'No cases on this page'}</strong><p>{busy ? 'Please wait.' : cases.length ? 'Try a different search or clear your filters.' : 'Refresh the list or check another page.'}</p>{!busy && filtersActive && <button className="secondary" onClick={() => {onSearch('');onStage('ALL')}}>Clear filters</button>}</div>}
      <div className="pipeline-footer"><span>Page {page + 1} · {cases.length} {cases.length === 1 ? 'case' : 'cases'} loaded</span><nav className="inline" aria-label="Case pages"><button className="secondary" disabled={busy || page === 0} onClick={onPrevious}>Previous page</button><button className="secondary" disabled={busy || !hasMore} onClick={onNext}>Next page</button></nav></div>
    </section>
    <section id="case-stages" className="cases-stages"><div className="cases-stages-top"><span className="cases-label">WORKFLOW OVERVIEW</span><span className="cases-page-badge">PAGE {page + 1}</span></div>
    <div className="pipeline-summary-heading"><div><h2>Page overview</h2><p>Stage counts reflect only the {cases.length} cases on this page. Select a stage to filter this page.</p></div></div>
    <div className="stage-overview" aria-label="Workflow stages on this page">{stages.map(item => <button key={item.status} type="button" className={stage === item.status ? 'stage-tile stage-tile-active' : 'stage-tile'} aria-pressed={stage === item.status} disabled={busy} onClick={() => {onStage(stage === item.status ? 'ALL' : item.status); document.getElementById('case-list')?.scrollIntoView({block:'start'});}}><span>{label(item.status)}</span><strong>{item.count}</strong></button>)}</div>
    </section>
  </div>;
}
