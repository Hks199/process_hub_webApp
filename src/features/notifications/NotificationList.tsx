export type Notification = { id: string; caseId: string; message: string; createdAt: string; read: boolean };

type Props = { notifications: Notification[]; hasMore: boolean; onRefresh: () => void; onOpen: (notification: Notification) => void };

export function NotificationList({ notifications, hasMore, onRefresh, onOpen }: Props) {
  return <section>
    {hasMore && <p>Showing the most recent 100 notifications. Older items are not available through this feed.</p>}
    <div className="section-head"><div><h2>Notifications</h2><p>Recent updates for cases available to your role.</p></div><button className="secondary" onClick={onRefresh}>Refresh</button></div>
    {notifications.length === 0 ? <p>No notifications available.</p> : notifications.map(notification => <div className="list-row" key={notification.id}><span><b>{notification.message === 'Case status: bank loan done' ? 'Case status: online bank loan form filled' : notification.message}</b><small>{new Date(notification.createdAt).toLocaleString()} / {notification.read ? 'Read' : 'Unread'}</small></span><button className="secondary" onClick={() => onOpen(notification)}>Open case</button></div>)}
  </section>;
}
