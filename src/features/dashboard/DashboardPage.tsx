import { workflowStages } from '../cases/stages';
import type { Dispatch, SetStateAction } from 'react';
import type { Dashboard, Person, User } from '../../types/domain';
import { formatPaise, label } from '../../utils/format';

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
  return <section><h2>Dashboard and reports</h2><p>A current snapshot of cases visible to your account. Dates filter when cases were created.</p><div className="form-grid"><label>From<input type="date" value={reportFrom} onChange={e=>setReportFrom(e.target.value)}/></label><label>To<input type="date" value={reportTo} onChange={e=>setReportTo(e.target.value)}/></label></div><div className="form-grid">{[['status','Status'],['department','Department'],['employee','Employee'],['vendor','Vendor'],['district','District'],['minCapacity','Minimum capacity (kW)'],['maxCapacity','Maximum capacity (kW)'],['installation','Installation'],...(['MD','PC','AH','BH','BE'].includes(user.role)?[['bank','Bank'],['loan','Loan progress'],['subsidy','Subsidy'],['disbursement','Disbursement']]:[])].map(([key,title])=><label key={key}>{title}{reportOptions[key]?<select value={reportFilters[key]||''} onChange={e=>setReportFilters(old=>({...old,[key]:e.target.value}))}><option value="">All</option>{reportOptions[key].filter(option=>key!=='department'||option!=='BANK'||['MD','PC','AH','BH','BE'].includes(user.role)).map(option=><option key={option} value={option}>{label(option)}</option>)}</select>:['employee','vendor'].includes(key)&&people.length?<select value={reportFilters[key]||''} onChange={e=>setReportFilters(old=>({...old,[key]:e.target.value}))}><option value="">All</option>{[...new Map([...people.map(p=>({id:p._id,name:p.name,role:p.role})),...(dashboard?.assignedWorkload||[]).map(p=>({id:p.userId,name:p.name,role:p.role}))].filter(p=>key==='vendor'?p.role==='VDR':['AE','BE','OE'].includes(p.role)).map(p=>[p.id,p])).values()].map(p=><option key={p.id} value={p.id}>{p.name} ({p.role})</option>)}</select>:<input value={reportFilters[key]||''} onChange={e=>setReportFilters(old=>({...old,[key]:e.target.value}))}/>}</label>)}</div><button onClick={()=>void run(async()=>{const q=new URLSearchParams();if(reportFrom)q.set('from',reportFrom);if(reportTo)q.set('to',reportTo);Object.entries(reportFilters).forEach(([key,value])=>{if(value.trim())q.set(key,value.trim())});setDashboard(await api('/dashboard?'+q))})}>Apply filters</button>{['MD','PC','AH'].includes(user.role)&&<button className="secondary" onClick={()=>void run(async()=>{const q=new URLSearchParams();if(reportFrom)q.set('from',reportFrom);if(reportTo)q.set('to',reportTo);Object.entries(reportFilters).forEach(([key,value])=>{if(value.trim())q.set(key,value.trim())});await download('/reports/cases.xlsx?'+q,'process-hub-cases.xlsx')})}>Download cases</button>}{dashboard&&<><h3>{dashboard.total} visible cases</h3><p>{dashboard.pendingFollowUps} open follow-ups / {dashboard.overdueFollowUps} overdue</p>{dashboard.financialSummary&&<p>Sanctioned: ₹{formatPaise(dashboard.financialSummary.sanctionedPaise)} · Verified: ₹{formatPaise(dashboard.financialSummary.verifiedPaise)} · Pending verification: ₹{formatPaise(dashboard.financialSummary.pendingPaise)} / Remaining: ₹{formatPaise(dashboard.financialSummary.remainingPaise)}</p>}<h3>Current assignments</h3>{dashboard.assignedWorkload?.map(row=><p key={row.userId}>{row.name} ({row.role}): {row.count} cases <small>ID: {row.userId}</small></p>)}<h3>Time in current stage</h3>{dashboard.stageAging.map(row=><p key={row.status}>{label(row.status)}: {row.averageDays} days average, {row.oldestDays} days oldest</p>)}{dashboard.byStatus.map(row=><div className="list-row" key={row.status}><span>{label(row.status)}</span><b>{row.count}</b></div>)}</>}</section>;
}
