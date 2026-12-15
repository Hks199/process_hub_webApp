import type { Case, CasePayment, PaymentPerson } from '../../types/domain';
import { formatPaise, label } from '../../utils/format';
import './DisbursementDetails.css';

const name = (person?: PaymentPerson) => person && typeof person === 'object' ? person.name : 'Unknown';
const money = (paise: number) => `₹${formatPaise(paise)}`;
const date = (value?: string) => value ? value.slice(0, 10) : 'Not provided';

export function DisbursementDetails({ item }: { item: Case }) {
  const summary = item.financialSummary;
  if (!summary) return null;
  const entries: { payment: CasePayment; status: string; tone: string }[] = [
    ...(item.pendingDisbursement ? [{ payment: item.pendingDisbursement, status: 'Awaiting BDH verification', tone: 'pending' }] : []),
    ...(item.disbursements || []).map(payment => ({ payment, status: 'Verified', tone: 'verified' })),
    ...(item.rejectedDisbursements || []).map(payment => ({ payment, status: 'Rejected', tone: 'rejected' }))
  ];
  const metrics = [
    { title: 'Sanctioned loan', value: summary.sanctionedPaise }, { title: 'Verified', value: summary.verifiedPaise },
    { title: 'Awaiting verification', value: summary.pendingPaise }, { title: 'Outstanding balance', value: summary.remainingPaise },
    { title: 'Available to submit', value: summary.availablePaise }
  ];
  return <section className="disbursement" aria-labelledby="disbursement-title">
    <div className="disbursement-header"><div><span className="disbursement-kicker">BANKING OVERVIEW</span><h3 id="disbursement-title">Loan disbursement</h3><p>Track the sanctioned loan and every payment in one place.</p></div><span className="disbursement-status">{summary.pendingPaise > 0 ? 'Awaiting BDH verification' : label(summary.disbursementStatus)}</span></div>
    {summary.sanctionedPaise > 0 ? <><div className="disbursement-metrics">{metrics.map(metric => <div className="disbursement-metric" key={metric.title}><span>{metric.title}</span><strong>{money(metric.value)}</strong></div>)}</div><p className="disbursement-note">Outstanding balance includes any amount awaiting verification.</p></> : <p className="disbursement-empty">No sanctioned loan has been recorded yet.</p>}
    <div className="disbursement-records-header"><div><h4>Disbursement records</h4><p>Payment references and verification details</p></div><span>{entries.length} {entries.length === 1 ? 'record' : 'records'}</span></div>
    {entries.length === 0 ? <p className="disbursement-empty">No disbursements have been submitted yet.</p> : <div className="disbursement-records">{entries.map(({payment, status, tone}, index) => <article className="disbursement-record" key={payment._id || `${status}-${index}`}>
      <div className="disbursement-record-header"><div><span>PAYMENT {index + 1}</span><strong>{money(payment.amountPaise ?? Math.round(payment.amount * 100))}</strong></div><span className={`disbursement-badge ${tone}`}>{status}</span></div>
      <dl className="disbursement-details"><div><dt>UTR number</dt><dd>{payment.utr || 'Not provided'}</dd></div><div><dt>Submitted by</dt><dd>{name(payment.submittedBy)} · {date(payment.submittedAt)}</dd></div>{payment.disbursementDate && <div><dt>Disbursement date</dt><dd>{date(payment.disbursementDate)}</dd></div>}{tone === 'verified' && <div><dt>Verified by</dt><dd>{name(payment.verifiedBy)} · {date(payment.verifiedAt)}</dd></div>}{tone === 'rejected' && <div><dt>Rejected by</dt><dd>{name(payment.rejectedBy)} · {date(payment.rejectedAt)}</dd></div>}</dl>
      {tone === 'rejected' && payment.reason && <p className="disbursement-reason"><strong>Reason</strong> {payment.reason}</p>}
    </article>)}</div>}
  </section>;
}
