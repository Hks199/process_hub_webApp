export function validateNewPassword(current: string, next: string): string | null {
  const trimmed = next.trim();
  if (!current.trim()) return 'Enter your current password.';
  if (trimmed.length < 12 || new TextEncoder().encode(trimmed).length > 72) return 'Use at least 12 characters and no more than 72 UTF-8 bytes.';
  if (trimmed === current.trim()) return 'Choose a different password.';
  return null;
}
