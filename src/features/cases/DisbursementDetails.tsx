import type { Case, CasePayment, PaymentPerson } from '../../types/domain';
import { formatPaise, label } from '../../utils/format';

const name = (person?: PaymentPerson) => person && typeof person === 'object' ? person.name : 'Unknown';
const amount = (payment: CasePayment) => formatPaise(payment.amountPaise ?? Math.round(payment.amount * 100));
const date = (value?: string) => value ? value.slice(0, 10) : 'Not provided';

export function DisbursementDetails({ item }: { item: Case }) {
  const summary = item.financialSummary;
  if (!summary) return null;
  const pending = item.pendingDisbursement;
  const entries = [
    ...(pending ? [{ payment: pending, status: 'Awaiting BDH verification' }] : []),
    ...(item.disbursements || []).map(payment => ({ payment, status: 'Verified' })),
    ...(item.rejectedDisbursements || []).map(payment => ({ payment, status: 'Rejected' }))
  ];
  return <section className="status"><h3>Loan disbursement</h3>
    <p>{summary.pendingPaise > 0 ? 'Awaiting BDH verification' : label(summary.disbursementStatus)}</p>
    {summary.sanctionedPaise > 0 ? <><p>Sanctioned loan: ₹{formatPaise(summary.sanctionedPaise)} · Verified: ₹{formatPaise(summary.verifiedPaise)} · Awaiting verification: ₹{formatPaise(summary.pendingPaise)}</p>
      <p>Outstanding balance: ₹{formatPaise(summary.remainingPaise)} (includes the amount awaiting verification) · Available to submit: ₹{formatPaise(summary.availablePaise)}</p></> : <p>No sanctioned loan has been recorded yet.</p>}
    <h4>Disbursement records</h4>
    {entries.length === 0 ? <p>No disbursements have been submitted.</p> : entries.map(({payment,status}, index) => <div className="list-row" key={payment._id || `${status}-${index}`}><span><strong>{status} · ₹{amount(payment)}</strong><br/>UTR: {payment.utr || 'Not provided'}<br/>Submitted by: {name(payment.submittedBy)} · Submitted: {date(payment.submittedAt)}{payment.disbursementDate && <> · Disbursement date: {date(payment.disbursementDate)}</>}{status === 'Verified' && <><br/>Verified by: {name(payment.verifiedBy)} · {date(payment.verifiedAt)}</>}{status === 'Rejected' && <><br/>Rejected by: {name(payment.rejectedBy)} · {date(payment.rejectedAt)}{payment.reason && <> · Reason: {payment.reason}</>}</>}</span></div>)}
  </section>;
}
