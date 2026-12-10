import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { notificationsApi } from '../api/client';

export default function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const panelRef = useRef(null);

  async function load() {
    try {
      const data = await notificationsApi.list();
      setItems(data.notifications);
      setUnread(data.unread);
    } catch {
      // ignore bell errors quietly
    }
  }

  useEffect(() => {
    load();
    const id = window.setInterval(load, 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    function onClick(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      await load();
      if (unread > 0) {
        await notificationsApi.markAllRead();
        setUnread(0);
        setItems((prev) => prev.map((n) => ({ ...n, read: true })));
      }
    }
  }

  return (
    <div className="notify-wrap" ref={panelRef}>
      <button type="button" className="notify-btn" onClick={toggle} aria-label="Notifications">
        <Bell size={16} />
        {unread > 0 && <span className="notify-dot">{unread > 9 ? '9+' : unread}</span>}
      </button>

      {open && (
        <div className="notify-panel">
          <div className="notify-head">
            <strong>Notifications</strong>
          </div>
          {items.length === 0 ? (
            <p className="muted notify-empty">No notifications yet.</p>
          ) : (
            <ul className="notify-list">
              {items.map((n) => (
                <li key={n.id} className={n.read ? '' : 'is-unread'}>
                  <strong>{n.title}</strong>
                  <p>{n.body}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
