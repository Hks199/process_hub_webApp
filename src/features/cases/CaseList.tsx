import type { Case } from '../../types/domain';
import { label } from '../../utils/format';

type Props = {
  cases: Case[];
  search: string;
  stage: string;
  hasMore: boolean;
  busy: boolean;
  onSearch: (value: string) => void;
  onStage: (value: string) => void;
  onRefresh: () => void;
  onLoadMore: () => void;
  onOpen: (id: string) => void;
};

export function CaseList({ cases, search, stage, hasMore, busy, onSearch, onStage, onRefresh, onLoadMore, onOpen }: Props) {
  const filtered = cases.filter(item => [item.customer?.customerName, item.customer?.customerCode, item.customer?.mobileNumber]
    .some(value => value?.toLowerCase().includes(search.trim().toLowerCase())) && (stage === 'ALL' || item.status === stage));
  return <>
    <div className="metrics">
      <div><small>YOUR WORKSPACE</small><strong>{cases.length}</strong><span>cases loaded</span></div>
      <div><small>READY TO REVIEW</small><strong>{cases.filter(item => item.status === 'ADMIN_REVIEW').length}</strong><span>reviews loaded</span></div>
      <div><small>OTHER STAGES</small><strong>{cases.filter(item => item.status !== 'ADMIN_REVIEW' && item.status !== 'SUBSIDY_DONE').length}</strong><span>other stages loaded</span></div>
      <div><small>SUBSIDY COMPLETE</small><strong>{cases.filter(item => item.status === 'SUBSIDY_DONE').length}</strong><span>subsidy stages loaded</span></div>
    </div>
    <section>
      <div className="section-head"><div><h2>Customer cases</h2><p>Choose a case to see its progress and available actions. Search filters the cases loaded so far.</p></div><button className="secondary" onClick={onRefresh} disabled={busy}>Refresh</button></div>
      <div className="case-filters"><label>Search loaded cases<input type="search" placeholder="Name, customer code or phone" value={search} onChange={event => onSearch(event.target.value)} /></label><label>Stage<select value={stage} onChange={event => onStage(event.target.value)}><option value="ALL">All stages</option>{[...new Set(cases.map(item => item.status))].sort().map(value => <option key={value} value={value}>{label(value)}</option>)}</select></label></div>
      <div className="table"><div className="table-head"><span>CUSTOMER</span><span>CONTACT</span><span>CURRENT STAGE</span><span /></div>{filtered.map(item => <button className="case-row" key={item._id} onClick={() => onOpen(item._id)}><span><b>{item.customer?.customerName || 'Customer'}</b><small>{item.customer?.customerCode}</small></span><span>{item.customer?.mobileNumber || '—'}</span><span><i>{label(item.status)}</i></span><span>View</span></button>)}{!filtered.length && <p className="empty">{cases.length ? 'No loaded cases match your search.' : 'No cases are available for your role yet.'}</p>}</div>
      {hasMore && <button className="secondary" disabled={busy} onClick={onLoadMore}>Load more cases</button>}
    </section>
  </>;
}
