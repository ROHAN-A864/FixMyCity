import { useMemo } from "react";

function NotificationCenter({
  notifications = [],
  onMarkRead,
  onMarkAllRead,
  onOpenComplaint,
}) {
  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.isRead).length,
    [notifications]
  );

  const formatDate = (value) => {
    if (!value) return "Recently";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Recently" : date.toLocaleString();
  };

  const iconFor = (type) => {
    if (type === "new_complaint") return "＋";
    if (type === "work_completed") return "✓";
    if (type === "complaint_reopened") return "↻";
    if (type === "citizen_confirmed") return "✓";
    return "●";
  };

  const openNotification = async (item) => {
    if (!item.isRead) await onMarkRead(item.id);
    onOpenComplaint?.(item);
  };

  return (
    <section style={{ padding: "28px", maxWidth: "1050px", margin: "0 auto" }}>
      <div style={{
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        gap: "16px",
        flexWrap: "wrap",
        marginBottom: "24px",
      }}>
        <div>
          <span style={{ color: "#64748b", fontSize: "12px", fontWeight: 800, letterSpacing: "1.4px" }}>
            ACTIVITY & UPDATES
          </span>
          <h1 style={{ margin: "6px 0" }}>Notification Center</h1>
          <p style={{ color: "#64748b", margin: 0 }}>
            {unreadCount ? `${unreadCount} unread notification${unreadCount === 1 ? "" : "s"}` : "You're all caught up."}
          </p>
        </div>
        <button
          type="button"
          onClick={onMarkAllRead}
          disabled={unreadCount === 0}
          style={{
            border: "1px solid #d1d5db",
            background: unreadCount ? "#173f32" : "#f3f4f6",
            color: unreadCount ? "#fff" : "#9ca3af",
            borderRadius: "10px",
            padding: "11px 16px",
            fontWeight: 700,
            cursor: unreadCount ? "pointer" : "not-allowed",
          }}
        >
          Mark all as read
        </button>
      </div>

      {notifications.length === 0 ? (
        <div style={{
          padding: "48px 24px",
          textAlign: "center",
          border: "1px dashed #cbd5e1",
          borderRadius: "16px",
          background: "#f8fafc",
        }}>
          <div style={{ fontSize: "34px", marginBottom: "10px" }}>♧</div>
          <h3 style={{ margin: "0 0 8px" }}>No notifications yet</h3>
          <p style={{ color: "#64748b", margin: 0 }}>
            Updates about complaints will appear here.
          </p>
        </div>
      ) : (
        <div style={{ display: "grid", gap: "12px" }}>
          {notifications.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => openNotification(item)}
              style={{
                width: "100%",
                display: "flex",
                gap: "14px",
                alignItems: "flex-start",
                textAlign: "left",
                padding: "18px",
                borderRadius: "14px",
                border: item.isRead ? "1px solid #e2e8f0" : "1px solid #9ab8a8",
                background: item.isRead ? "#fff" : "#f0f7f3",
                cursor: "pointer",
                color: "#17211d",
              }}
            >
              <span style={{
                flex: "0 0 38px",
                height: "38px",
                display: "grid",
                placeItems: "center",
                borderRadius: "12px",
                background: "#e4eee8",
                color: "#173f32",
                fontSize: "20px",
                fontWeight: 800,
              }}>{iconFor(item.type)}</span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                  <strong>{item.title}</strong>
                  {!item.isRead && (
                    <span style={{
                      fontSize: "10px",
                      color: "#166534",
                      background: "#dcfce7",
                      borderRadius: "999px",
                      padding: "3px 7px",
                      fontWeight: 800,
                    }}>NEW</span>
                  )}
                </span>
                <span style={{ display: "block", color: "#475569", marginTop: "5px", lineHeight: 1.5 }}>
                  {item.message}
                </span>
                <span style={{ display: "block", color: "#94a3b8", fontSize: "12px", marginTop: "8px" }}>
                  {item.trackingId ? `${item.trackingId} · ` : ""}{formatDate(item.createdAt)}
                </span>
              </span>
              <span style={{ color: "#64748b", fontSize: "20px" }}>›</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

export default NotificationCenter;
