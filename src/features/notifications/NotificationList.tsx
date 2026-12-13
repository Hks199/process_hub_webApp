export type Notification = { id: string; caseId: string; message: string; createdAt: string; read: boolean; kind?:'query'; queryId?:string };

type Props = { notifications: Notification[]; hasMore: boolean; onRefresh: () => void; onOpen: (notification: Notification) => void };

export function NotificationList({ notifications, hasMore, onRefresh, onOpen }: Props) {
  return <section>
    {hasMore && <p>Showing up to 100 notifications, with unread items first.</p>}
    <div className="section-head"><div><h2>Notifications</h2><p>Recent updates for cases available to your role.</p></div><button className="secondary" onClick={onRefresh}>Refresh</button></div>
    {notifications.length === 0 ? <p>No notifications available.</p> : notifications.map(notification => <div className={`list-row notification-row ${notification.read ? 'notification-read' : 'notification-unread'}`} key={notification.id}><span><b>{['Case status: bank loan done', 'Case status: online bank loan form filled'].includes(notification.message) ? 'Case status: bank loan online done' : notification.message}</b><small>{new Date(notification.createdAt).toLocaleString()} / {notification.read ? 'Read' : 'Unread'}</small></span><button className="secondary" onClick={() => onOpen(notification)}>{notification.kind==='query'?'Open query':'Open case'}</button></div>)}
  </section>;
}
