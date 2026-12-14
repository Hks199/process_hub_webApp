import { bankPdfItems } from './bankPdfItems';
type Props = { checked: string[]; onChange?: (value: string[]) => void; odisha: boolean; reviewed?: boolean; onReviewed?: (value: boolean) => void; readonly?: boolean };
export function BankPdfChecklist({ checked, onChange, odisha, reviewed, onReviewed, readonly = false }: Props) {
 const items = bankPdfItems.filter(([key]) => key !== 'ODISHA_METER_REFERENCE_ELECTRIC_BILL' || odisha);
 const count = items.filter(([key]) => checked.includes(key)).length;
 return <section className="pdf-checklist" aria-label="Approval PDF document checklist">
  <div className="pdf-checklist-header"><div><span className="pdf-checklist-kicker">DOCUMENT REVIEW</span><h4>Approval PDF checklist</h4><p>{readonly ? 'Documents marked present during the review.' : 'Open the PDF and select the documents you find inside.'}</p></div><div className="pdf-checklist-count"><strong>{count} / {items.length}</strong><span>PRESENT</span></div></div>
  {!readonly && <p className="pdf-checklist-tip">Manual review · Leave items unchecked if they are not in the PDF.</p>}
  <div className="pdf-checklist-grid">{items.map(([key, title]) => { const selected = checked.includes(key); return <label key={key} className={`pdf-checklist-item${selected ? ' is-selected' : ''}`}><input type="checkbox" checked={selected} disabled={readonly} onChange={e => { onChange?.(e.target.checked ? [...checked, key] : checked.filter(value => value !== key)); onReviewed?.(false); }}/><span className="pdf-checklist-name">{title}</span><span className="pdf-checklist-status">{selected ? 'Present' : 'Not marked'}</span></label>; })}</div>
  {!readonly && <label className={`pdf-checklist-confirm${reviewed ? ' is-selected' : ''}`}><input type="checkbox" checked={!!reviewed} onChange={e => onReviewed?.(e.target.checked)}/><span><strong>Confirm your review</strong><small>I reviewed the PDF and marked the documents present.</small></span></label>}
 </section>;
}
