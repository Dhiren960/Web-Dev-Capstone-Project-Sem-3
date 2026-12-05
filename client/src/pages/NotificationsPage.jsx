import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { adminService } from '../services/adminService';
import { getErrorMessage } from '../services/api';
import EmptyState from '../components/common/EmptyState';

export default function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    fetchNotifications,
  } = useStore();
  const { showToast } = useToast();
  const [filter, setFilter] = useState('all');

  const visible =
    filter === 'unread' ? notifications.filter((n) => !n.isRead) : notifications;

  const handleDelete = async (id) => {
    try {
      await adminService.deleteNotification(id);
      await fetchNotifications();
      showToast('Notification deleted.', 'info');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900">Notifications</h1>
          <p className="mt-1 text-sm text-slate-500">
            {unreadCount} unread alert{unreadCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="rounded-xl border border-slate-200 bg-white p-1 flex">
            {['all', 'unread'].map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFilter(f)}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize ${
                  filter === f ? 'bg-brand-600 text-white' : 'text-slate-600'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <CheckCheck className="h-4 w-4 text-emerald-600" />
              Mark All Read
            </button>
          )}
        </div>
      </div>

      <div className="mt-6 space-y-3">
        {visible.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="No notifications to show"
            description="Order status updates, payment confirmations, and store alerts will appear here."
          />
        ) : (
          visible.map((notif) => (
            <div
              key={notif._id}
              className={`rounded-2xl border p-4 flex items-start justify-between gap-4 transition ${
                notif.isRead
                  ? 'border-slate-200 bg-white'
                  : 'border-brand-200 bg-brand-50/40'
              }`}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  {!notif.isRead && (
                    <span className="h-2 w-2 rounded-full bg-brand-600 shrink-0" />
                  )}
                  <h3 className="text-sm font-bold text-slate-900">{notif.title}</h3>
                </div>
                <p className="mt-1 text-sm text-slate-600">{notif.message}</p>
                <div className="mt-2 flex items-center gap-4 text-xs text-slate-400">
                  <span>{new Date(notif.createdAt).toLocaleString()}</span>
                  {notif.link && (
                    <Link
                      to={notif.link}
                      onClick={() => !notif.isRead && markNotificationRead(notif._id)}
                      className="font-semibold text-brand-600 hover:underline"
                    >
                      View Details
                    </Link>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {!notif.isRead && (
                  <button
                    type="button"
                    onClick={() => markNotificationRead(notif._id)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Mark Read
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(notif._id)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  aria-label="Delete notification"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
