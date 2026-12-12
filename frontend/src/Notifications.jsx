import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase";

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      setError("");

      const {
        data: { user },
        error: authError
      } = await supabase.auth.getUser();

      if (authError) throw authError;

      if (!user) {
        setError("Please log in to view your notifications.");
        return;
      }

      const { data, error: fetchError } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (fetchError) throw fetchError;

      setNotifications(data || []);
    } catch (err) {
      console.error("Notification loading error:", err);
      setError("Unable to load notifications. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (id) => {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id);

    if (error) {
      console.error(error);
      setError("Unable to update notification.");
      return;
    }

    setNotifications((previous) =>
      previous.map((item) =>
        item.id === id ? { ...item, is_read: true } : item
      )
    );
  };

  const markAllAsRead = async () => {
    const unreadIds = notifications
      .filter((item) => !item.is_read)
      .map((item) => item.id);

    if (unreadIds.length === 0) return;

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .in("id", unreadIds);

    if (error) {
      console.error(error);
      setError("Unable to mark all notifications as read.");
      return;
    }

    setNotifications((previous) =>
      previous.map((item) => ({ ...item, is_read: true }))
    );
  };

  const deleteNotification = async (id) => {
    const { error } = await supabase
      .from("notifications")
      .delete()
      .eq("id", id);

    if (error) {
      console.error(error);
      setError("Unable to delete notification.");
      return;
    }

    setNotifications((previous) =>
      previous.filter((item) => item.id !== id)
    );
  };

  const unreadCount = notifications.filter(
    (item) => !item.is_read
  ).length;

  const getIcon = (type) => {
    const icons = {
      drive: "💼",
      application: "📄",
      selection: "🎉",
      deadline: "⏰",
      general: "🔔"
    };

    return icons[type] || "🔔";
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    });
  };

  return (
    <div className="aptitude-container">
      <div className="aptitude-header">
        <div>
          <span className="aptitude-label">
            PLACEMENT UPDATES
          </span>
          <h1>Notifications</h1>
          <p>
            Stay updated with placement drives and application announcements.
          </p>
        </div>
      </div>

      <div className="aptitude-card">
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12
          }}
        >
          <div>
            <h2>Your Notifications</h2>
            <p>
              {unreadCount} unread notification
              {unreadCount !== 1 ? "s" : ""}
            </p>
          </div>

          <button
            className="aptitude-secondary"
            onClick={markAllAsRead}
            disabled={unreadCount === 0}
          >
            Mark All as Read
          </button>
        </div>

        {loading && <p>Loading notifications...</p>}

        {error && (
          <p role="alert" style={{ color: "#dc2626" }}>
            {error}
          </p>
        )}

        {!loading && !error && notifications.length === 0 && (
          <div className="aptitude-review">
            <h3>You're all caught up!</h3>
            <p>
              New placement announcements will appear here.
            </p>
          </div>
        )}

        {!loading &&
          notifications.map((notification) => (
            <div
              className="aptitude-review"
              key={notification.id}
              style={{
                marginTop: 14,
                borderLeft: notification.is_read
                  ? "4px solid #9ca3af"
                  : "4px solid #2563eb",
                opacity: notification.is_read ? 0.75 : 1
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap"
                }}
              >
                <strong>
                  {getIcon(notification.notification_type)}{" "}
                  {notification.title}
                </strong>

                {!notification.is_read && (
                  <span style={{ color: "#2563eb" }}>
                    ● New
                  </span>
                )}
              </div>

              <p>{notification.message}</p>

              <small>
                {formatDate(notification.created_at)}
              </small>

              <div
                className="aptitude-categories"
                style={{ marginTop: 12 }}
              >
                {!notification.is_read && (
                  <button
                    className="aptitude-secondary"
                    onClick={() => markAsRead(notification.id)}
                  >
                    Mark as Read
                  </button>
                )}

                <button
                  className="aptitude-secondary"
                  onClick={() => deleteNotification(notification.id)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}

        <button
          className="aptitude-secondary"
          onClick={fetchNotifications}
          style={{ marginTop: 16 }}
        >
          Refresh Notifications
        </button>
      </div>
    </div>
  );
}