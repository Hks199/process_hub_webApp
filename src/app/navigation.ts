export type Tab = 'cases' | 'customers' | 'users' | 'dashboard' | 'master' | 'notifications' | 'profile' | 'queries';
type Entry = { id: Tab; label: string; roles?: readonly string[] };

const roles = new Set(['MD', 'PC', 'AH', 'AE', 'BH', 'ABDH', 'BE', 'OH', 'AOH', 'OE', 'VDR', 'DISCOM', 'CP', 'RM', 'ACCOUNTANT']);

const entries: readonly Entry[] = [
  { id: 'cases', label: 'Customer pipeline' },
  { id: 'customers', label: 'Add a customer', roles: ['MD', 'PC', 'AH'] },
  { id: 'users', label: 'Team access', roles: ['MD'] },
  { id: 'dashboard', label: 'Dashboard & reports' },
  { id: 'master', label: 'Master data', roles: ['MD', 'PC'] },
  { id: 'queries', label: 'Customer queries' },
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
  if (path === '/settings') return 'master';
  return entries.find(entry => routeFor(entry.id) === path)?.id ?? null;
}
