const roleNames: Record<string, string> = {
  MD: 'Managing Director', PC: 'Process Coordinator', AH: 'Admin Head', AE: 'Admin Executive',
  BH: 'Bank and Discom Head (BDH)', ABDH: 'Assistant Bank and Discom Head (ABDH)', BE: 'BANK and DISCOM Executive', OH: 'Operation Head', AOH: 'Assistant Operation Head (AOH)', OE: 'Operation Executive',
  VDR: 'Vendor', DISCOM: 'Bank and Discom Head (BDH)', CP: 'Channel Partner', RM: 'Relationship Manager', ACCOUNTANT: 'Accountant'
};
export const roleLabel = (role: string): string => roleNames[role] ?? role;
export function label(value: string): string {
  if (value === 'FILE_SUBMITTED_TO_DISCOM_FOR_GENERATION_METER') return 'File Submitted to DISCOM for Generation Meter';
  if (value === 'GENERATION_METER_ISSUED') return 'Generation Meter Issued';
  if (value === 'GENERATION_METER_INSTALLATION_DONE') return 'Generation Meter Installation Done';
  if (value === 'DIGITAL_APPROVAL_LETTER_AND_QUOTATION') return 'Digital Approval Letter';
  if (value === 'SEND_TO_VENDOR') return 'Process for Dispatch';
  if (value === 'DOCUMENT_SUBMITTED_TO_BANK') return 'Bank File Submitted';
  if (value === 'PHS_DONE') return 'PHS Done (Physical House Survey)';
  if (value === 'LOAN_SANCTION_DONE') return 'Loan Sanctioned';
  if (value === 'BANK_LOAN_DONE_WITH_NAME_CORRECTION') return 'Bank Loan Online Done With Name Correction';
  if (value === 'CORRECTION_DOCUMENT_REQUIRED') return 'Document Required';
  if (value === 'CORRECTION_DOCUMENT_PROVIDED') return 'Document Provided';
  if (value === 'NAME_DOCUMENT_SUBMITTED_TO_DISCOM') return 'Submitted to DISCOM';
  if (value === 'NAME_DOCUMENT_REQUIRED') return 'Document Required';
  if (value === 'NAME_DOCUMENT_PROVIDED') return 'Document Provided';
  if (value === 'NAME_CHANGE_IN_PROCESS') return 'Name Change in Progress';
  if (value === 'NAME_MODIFICATION_DONE') return 'Name Changes Done';
  if (value === 'DISCOM') return 'Discom';
  if (roleNames[value]) return roleNames[value];
  if (value === 'BANK_LOAN_DONE') return 'Bank Loan Online Done';
  return value.replaceAll('_', ' ').toLowerCase().replace(/\b\w/g, char => char.toUpperCase());
}

export function safeExternalUrl(value: unknown): string {
  if (typeof value !== 'string') throw new Error('Invalid document link');
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('The document link must use HTTPS and contain no credentials');
  return url.href;
}

export function formatPaise(paise: number): string {
  if (!Number.isSafeInteger(paise)) throw new Error('Invalid amount');
  const negative = paise < 0;
  const digits = String(Math.abs(paise)).padStart(3, '0');
  return `${negative ? '-' : ''}${digits.slice(0, -2)}.${digits.slice(-2)}`;
}
