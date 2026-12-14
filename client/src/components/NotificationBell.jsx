import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { notificationsApi } from '../api';

const CHECK_EVERY_MS = 60 * 1000; // ask the server for new notifications once a minute

// Bell icon with the number of unread notifications.
export default function NotificationBell() {
  const [unread, setUnread] = useState(0);
  const location = useLocation(); // re-check after every page change too

  useEffect(() => {
    let ignore = false;
    const check = () =>
      notificationsApi
        .list({ unread: 'true', limit: 1 })
        .then((data) => !ignore && setUnread(data.unreadCount))
        .catch(() => {}); // a failed check just keeps the old number

    check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    return () => {
      ignore = true;
      clearInterval(timer);
    };
  }, [location.pathname]);

  return (
    <Link
      to="/notifications"
      className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100"
      aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
    >
      <Bell className="h-5 w-5" aria-hidden="true" />
      {unread > 0 && (
        <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
          {unread > 9 ? '9+' : unread}
        </span>
      )}
    </Link>
  );
}
