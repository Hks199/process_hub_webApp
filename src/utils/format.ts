const roleNames: Record<string, string> = {
  MD: 'Managing Director', PC: 'Process Coordinator', AH: 'Admin Head', AE: 'Admin Executive',
  BH: 'Bank Head', BE: 'BANK and DISCOM Executive', OH: 'Operation Head', OE: 'Operation Executive',
  VDR: 'Vendor', DISCOM: 'Distribution Company (DISCOM)', CP: 'Channel Partner', RM: 'Relationship Manager'
};
export const roleLabel = (role: string): string => roleNames[role] ?? role;
export function label(value: string): string {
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
