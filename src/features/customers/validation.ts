export function validateCustomer(name: string, mobile: string, district: string, address: string, capacity: string): string | null {
  if (!name.trim() || name.trim().length > 160) return 'Enter a customer name of up to 160 characters.';
  const phone = mobile.trim();
  if (phone.length > 30 || !/^\+?[0-9 ()-]+$/.test(phone) || !/^\+?[0-9]{8,15}$/.test(phone.replace(/[ ()-]/g, ''))) return 'Enter a valid mobile number with 8 to 15 digits.';
  if (district.trim().length > 120 || address.trim().length > 1000) return 'District or address is too long.';
  if (capacity.trim() && (!Number.isFinite(Number(capacity)) || Number(capacity) <= 0)) return 'Capacity must be a positive number.';
  return null;
}
