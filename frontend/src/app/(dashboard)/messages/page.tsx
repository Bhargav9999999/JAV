'use client'

import { useNotifications } from '@/hooks/useNotifications'

export default function MessagesPage() {
  const { notifications, loading, unreadCount, markAllRead, registerPush } =
    useNotifications()

  return (
    <div className="p-6 space-y-4 max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Messages</h1>
          <p className="text-sm text-gray-400 mt-1">
            {unreadCount > 0 ? `${unreadCount} unread` : 'No unread notifications'}
          </p>
        </div>
        <div className="flex gap-2">
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              className="px-3 py-1.5 text-xs text-gray-300 border border-gray-700 rounded hover:text-white"
            >
              Mark all read
            </button>
          )}
          <button
            onClick={() => registerPush().catch((e) => alert(e.message))}
            className="px-3 py-1.5 text-xs bg-cyan-600 hover:bg-cyan-500 text-white rounded"
          >
            Enable push
          </button>
        </div>
      </div>

      {loading ? (
        <p className="text-sm text-gray-500">Loading...</p>
      ) : notifications.length === 0 ? (
        <p className="text-sm text-gray-500 py-8 text-center">
          No notifications yet.
        </p>
      ) : (
        <div className="space-y-2">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-3 border rounded ${
                n.is_read
                  ? 'bg-gray-900 border-gray-800'
                  : 'bg-gray-900 border-cyan-900/50'
              }`}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-white">{n.title}</p>
                <span className="text-xs text-gray-500">
                  {new Date(n.created_at).toLocaleString()}
                </span>
              </div>
              <p className="text-sm text-gray-400 mt-1">{n.body}</p>
              {n.link && (
                <a
                  href={n.link}
                  className="text-xs text-cyan-500 hover:text-cyan-400 mt-1 inline-block"
                >
                  Open →
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}