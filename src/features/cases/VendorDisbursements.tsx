import type { Case } from '../../types/domain';
import { formatPaise } from '../../utils/format';
import './DisbursementDetails.css';

export function VendorDisbursements({ payments = [] }: { payments?: Case['vendorDisbursements'] }) {
  return <section className="vendor-disbursement" aria-labelledby="vendor-disbursement-title">
    <div className="vendor-disbursement-header"><div><span className="vendor-disbursement-kicker">PAYMENT OVERVIEW</span><h3 id="vendor-disbursement-title">Verified loan disbursements</h3><p>Payment details verified by the bank team.</p></div><span className="vendor-disbursement-count">{payments.length} {payments.length === 1 ? 'payment' : 'payments'}</span></div>
    {payments.length === 0 ? <p className="vendor-disbursement-empty">No verified disbursements are available yet.</p> : <div className="vendor-disbursement-grid">{payments.map((payment, index) => <article className="vendor-payment" key={`${payment.utr}-${index}`}>
      <div className="vendor-payment-head"><div><span className="vendor-payment-label">DISBURSEMENT {index + 1}</span><strong>₹{formatPaise(payment.amountPaise)}</strong></div><span className="vendor-payment-badge">✓ Verified</span></div>
      <div className="vendor-payment-utr"><span className="vendor-payment-label">UTR NUMBER</span><strong>{payment.utr || 'Not provided'}</strong></div>
      <dl className="vendor-payment-dates"><div><dt>DISBURSEMENT DATE</dt><dd>{payment.disbursementDate?.slice(0, 10) || 'Not provided'}</dd></div><div><dt>VERIFIED ON</dt><dd>{payment.verifiedAt?.slice(0, 10) || 'Not provided'}</dd></div></dl>
    </article>)}</div>}
  </section>;
}
