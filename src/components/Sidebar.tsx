import { roleLabel } from '../utils/format';
﻿import type { User } from '../types/domain';
import { navigationFor, type Tab } from '../app/navigation';

type Props = { unreadNotifications:number; logo: string; user: User; tab: string; onNavigate: (tab: Tab) => void; onLogout: () => void };
const icons:Record<Tab,string>={cases:'M4 5h16v5H4z M4 14h7v5H4z M14 14h6v5h-6z',customers:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M5 20c0-4 3-6 7-6s7 2 7 6 M19 4v6 M16 7h6',users:'M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 20c0-4 3-6 7-6s7 2 7 6 M16 5a4 4 0 0 1 0 7 M18 14c2 1 4 3 4 6',dashboard:'M4 20V10 M10 20V4 M16 20v-7 M22 20H2',master:'M4 6h16v12H4z M4 10h16 M9 10v8',queries:'M4 5h16v11H9l-5 4z',notifications:'M6 17h12l-1.5-2V10a4.5 4.5 0 1 0-9 0v5z M10 20h4',profile:'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M5 20c0-4 3-6 7-6s7 2 7 6'};
export function Sidebar({ unreadNotifications, logo, user, tab, onNavigate, onLogout }: Props) {
  const items = navigationFor(user.role);
  return <aside>
    <div className="brand"><img src={logo} alt="Sunvika" /><span className="brand-label">Process Hub</span></div>
    <div className="nav-label">WORKSPACE <span> / </span> OVERVIEW</div>
    <nav aria-label="Workspace">{items.map(item => <button key={item.id} className={tab === item.id ? 'nav active' : 'nav'} aria-current={tab === item.id ? 'page' : undefined} onClick={() => onNavigate(item.id)}><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={icons[item.id]}/></svg><span>{item.label}</span>{item.id==='notifications'&&unreadNotifications>0&&<span className="notification-badge" aria-label={`${unreadNotifications} unread notifications`}>{unreadNotifications}</span>}</button>)}</nav>
    <div className="profile"><div className="profile-avatar" aria-hidden="true">{user.name[0]?.toUpperCase()}</div><div className="profile-identity"><b>{user.name}</b><small>{roleLabel(user.role)}</small></div><button className="text-btn" onClick={onLogout}>Sign out</button></div>
  </aside>;
}
