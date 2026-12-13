import { workflowStages } from '../cases/stages';
import type { Dispatch, SetStateAction } from 'react';
import type { Dashboard, Person, User } from '../../types/domain';
import { formatPaise, label, roleLabel } from '../../utils/format';

const reportOptions:Record<string,string[]>={status:[...workflowStages],department:['ADMIN','BANK','OPERATIONS','VENDOR','DISCOM'],installation:['HOLD','IN_PROCESS','DONE'],loan:['NOT_STARTED','DOCUMENT_PREPARATION','DOCUMENT_SENT_TO_BANK','LOAN_IN_PROCESS','LOAN_APPROVED','LOAN_REJECTED'],subsidy:['SENT','IN_PROCESS','DONE'],disbursement:['NONE','PARTIAL','FULL','PENDING']};

type Props = {
  user: User;
  people: Person[];
  dashboard: Dashboard | null;
  setDashboard: Dispatch<SetStateAction<Dashboard | null>>;
  reportFilters: Record<string, string>;
  setReportFilters: Dispatch<SetStateAction<Record<string, string>>>;
  reportFrom: string;
  setReportFrom: Dispatch<SetStateAction<string>>;
  reportTo: string;
  setReportTo: Dispatch<SetStateAction<string>>;
  api: (path: string) => Promise<Dashboard>;
  download: (path: string, name: string) => Promise<void>;
  run: (fn: () => Promise<void>) => Promise<void>;
};

export function DashboardPage({ user, people, dashboard, setDashboard, reportFilters, setReportFilters, reportFrom, setReportFrom, reportTo, setReportTo, api, download, run }: Props) {
  return <section><h2>Dashboard and reports</h2><p>A current snapshot of cases visible to your account. Dates filter when cases were created.</p><div className="form-grid"><label>From<input type="date" value={reportFrom} onChange={e=>setReportFrom(e.target.value)}/></label><label>To<input type="date" value={reportTo} onChange={e=>setReportTo(e.target.value)}/></label></div><div className="form-grid">{[['status','Status'],['department','Department'],['employee','Employee'],['vendor','Vendor'],['district','District'],['minCapacity','Minimum capacity (kW)'],['maxCapacity','Maximum capacity (kW)'],['installation','Installation'],...(['MD','PC','AH','BH', 'ABDH', 'DISCOM','BE','ACCOUNTANT'].includes(user.role)?[['bank','Bank'],['loan','Loan progress'],['disbursement','Disbursement']]:[])].map(([key,title])=><label key={key}>{title}{reportOptions[key]?<select value={reportFilters[key]||''} onChange={e=>setReportFilters(old=>({...old,[key]:e.target.value}))}><option value="">All</option>{reportOptions[key].filter(option=>key!=='department'||option!=='BANK'||['MD','PC','AH','BH', 'ABDH', 'DISCOM','BE','ACCOUNTANT'].includes(user.role)).map(option=><option key={option} value={option}>{label(option)}</option>)}</select>:['employee','vendor'].includes(key)&&people.length?<select value={reportFilters[key]||''} onChange={e=>setReportFilters(old=>({...old,[key]:e.target.value}))}><option value="">All</option>{[...new Map([...people.map(p=>({id:p._id,name:p.name,role:p.role})),...(dashboard?.assignedWorkload||[]).map(p=>({id:p.userId,name:p.name,role:p.role}))].filter(p=>key==='vendor'?p.role==='VDR':['AE','BE','OE'].includes(p.role)).map(p=>[p.id,p])).values()].map(p=><option key={p.id} value={p.id}>{p.name} ({roleLabel(p.role)})</option>)}</select>:<input value={reportFilters[key]||''} onChange={e=>setReportFilters(old=>({...old,[key]:e.target.value}))}/>}</label>)}</div><button onClick={()=>void run(async()=>{const q=new URLSearchParams();if(reportFrom)q.set('from',reportFrom);if(reportTo)q.set('to',reportTo);Object.entries(reportFilters).forEach(([key,value])=>{if(value.trim())q.set(key,value.trim())});setDashboard(await api('/dashboard?'+q))})}>Apply filters</button>{['MD','PC','AH'].includes(user.role)&&<button className="secondary" onClick={()=>void run(async()=>{const q=new URLSearchParams();if(reportFrom)q.set('from',reportFrom);if(reportTo)q.set('to',reportTo);Object.entries(reportFilters).forEach(([key,value])=>{if(value.trim())q.set(key,value.trim())});await download('/reports/cases.xlsx?'+q,'process-hub-cases.xlsx')})}>Download cases</button>}{dashboard&&<div className="dashboard-results" aria-label="Dashboard results">
    <div className="dashboard-results-heading"><div><span className="dashboard-kicker">YOUR OVERVIEW</span><h2>Results at a glance</h2><p>Summary for the last applied filters.</p></div></div>
    <div className="dashboard-metrics">
      <div className="dashboard-metric dashboard-metric-primary"><span>Visible cases</span><strong>{dashboard.total}</strong><small>Cases in your view</small></div>
      <div className="dashboard-metric"><span>Open follow-ups</span><strong>{dashboard.pendingFollowUps}</strong><small>Awaiting action</small></div>
      <div className="dashboard-metric dashboard-metric-alert"><span>Overdue follow-ups</span><strong>{dashboard.overdueFollowUps}</strong><small>Need attention</small></div>
    </div>
    {dashboard.financialSummary&&<div className="dashboard-panel"><div className="dashboard-panel-heading"><div><span className="dashboard-kicker">FINANCIAL OVERVIEW</span><h3>Disbursement summary</h3></div></div><div className="dashboard-financials">{[['Sanctioned',dashboard.financialSummary.sanctionedPaise],['Verified',dashboard.financialSummary.verifiedPaise],['Pending verification',dashboard.financialSummary.pendingPaise],['Remaining',dashboard.financialSummary.remainingPaise]].map(([title,amount])=><div key={title}><span>{title}</span><strong>?{formatPaise(amount as number)}</strong></div>)}</div></div>}
    <div className="dashboard-panels"><div className="dashboard-panel"><div className="dashboard-panel-heading"><div><span className="dashboard-kicker">TEAM WORKLOAD</span><h3>Current assignments</h3></div></div>{dashboard.assignedWorkload?.length?<div className="dashboard-rows">{dashboard.assignedWorkload.map(row=><div className="dashboard-result-row" key={row.userId}><span><b>{row.name}</b><small>{roleLabel(row.role)}</small></span><strong>{row.count} <small>cases</small></strong></div>)}</div>:<p className="dashboard-empty">No assignments to show for these results.</p>}</div>
    <div className="dashboard-panel"><div className="dashboard-panel-heading"><div><span className="dashboard-kicker">PIPELINE HEALTH</span><h3>Time in current stage</h3></div></div>{dashboard.stageAging.length?<div className="dashboard-rows">{dashboard.stageAging.map(row=><div className="dashboard-result-row" key={row.status}><span><b>{label(row.status)}</b><small>{row.count} cases</small></span><strong>{row.averageDays} days <small>avg ? {row.oldestDays} days oldest</small></strong></div>)}</div>:<p className="dashboard-empty">No stage timing data for these results.</p>}</div></div>
    <div className="dashboard-panel"><div className="dashboard-panel-heading"><div><span className="dashboard-kicker">CASE DISTRIBUTION</span><h3>Cases by stage</h3></div></div>{dashboard.byStatus.length?<div className="dashboard-stage-grid">{dashboard.byStatus.map(row=><div className="dashboard-stage" key={row.status}><span>{label(row.status)}</span><strong>{row.count}</strong></div>)}</div>:<p className="dashboard-empty">No cases match these results.</p>}</div>
  </div>}</section>;
}
