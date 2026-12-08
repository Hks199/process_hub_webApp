export type Tab = 'cases' | 'customers' | 'users' | 'settings' | 'dashboard' | 'master' | 'notifications' | 'profile';
type Entry = { id: Tab; label: string; roles?: readonly string[] };

const roles = new Set(['MD', 'PC', 'AH', 'AE', 'BH', 'BE', 'OH', 'OE', 'VDR', 'DISCOM']);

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
  return roles.has(role) ? entries.filter(entry => !entry.roles || entry.roles.includes(role)) : [];
}

export function canNavigate(role: string, tab: Tab): boolean {
  return navigationFor(role).some(entry => entry.id === tab);
}

export function routeFor(tab: Tab): string { return `/${tab}`; }

export function tabForRoute(pathname: string): Tab | null {
  const path = pathname.replace(/\/+$/, '') || '/';
  if (path === '/') return 'cases';
  return entries.find(entry => routeFor(entry.id) === path)?.id ?? null;
}
