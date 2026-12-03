import type { User } from '../types/domain';
import { navigationFor, type Tab } from '../app/navigation';

type Props = { logo: string; user: User; tab: string; onNavigate: (tab: Tab) => void; onLogout: () => void };

export function Sidebar({ logo, user, tab, onNavigate, onLogout }: Props) {
  const items = navigationFor(user.role);
  return <aside>
    <div className="brand"><img src={logo} alt="Sunvika" /><span className="brand-label">Process Hub</span></div>
    <div className="nav-label">WORKSPACE</div>
    <nav aria-label="Workspace">{items.map(item => <button key={item.id} className={tab === item.id ? 'nav active' : 'nav'} aria-current={tab === item.id ? 'page' : undefined} onClick={() => onNavigate(item.id)}>{item.label}</button>)}</nav>
    <div className="profile"><b>{user.name}</b><small>{user.role}</small><button className="text-btn" onClick={onLogout}>Sign out</button></div>
  </aside>;
}
