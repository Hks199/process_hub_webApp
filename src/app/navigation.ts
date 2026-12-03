export type Tab = 'cases' | 'customers' | 'users' | 'settings' | 'dashboard' | 'master' | 'notifications' | 'profile';
type Entry = { id: Tab; label: string; roles?: readonly string[] };

const entries: readonly Entry[] = [
  { id: 'cases', label: 'Customer pipeline' },
  { id: 'customers', label: 'Add a customer', roles: ['MD', 'PC', 'AH'] },
  { id: 'users', label: 'Team access', roles: ['MD'] },
  { id: 'settings', label: 'Dynamic values', roles: ['MD'] },
  { id: 'dashboard', label: 'Dashboard & reports' },
  { id: 'master', label: 'Master data', roles: ['MD', 'PC'] },
  { id: 'notifications', label: 'Notifications' },
  { id: 'profile', label: 'Profile' },
];

// Presentation only. The API independently checks every request.
export function navigationFor(role: string): readonly Entry[] {
  return entries.filter(entry => !entry.roles || entry.roles.includes(role));
}

export function canNavigate(role: string, tab: Tab): boolean {
  return navigationFor(role).some(entry => entry.id === tab);
}
