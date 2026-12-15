import React, { useEffect, useState, useCallback, useMemo } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import UserLayout from "@/layout/UserLayout";
import styles from "./index.module.css";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:9090";
const TABS = ["All", "Unread", "Read"];

function formatTimeAgo(dateString) {
  if (!dateString) return "";
  const diffSec = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
  if (diffSec < 60) return "Just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay}d ago`;
}

export default function NotificationsPage() {
  const router = useRouter();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("All");
  const [markingAll, setMarkingAll] = useState(false);

  const loadNotifications = useCallback(async () => {
    const token =
      typeof window !== "undefined" ? localStorage.getItem("token") : null;
    if (!token) {
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/notifications`, {
        params: { token },
      });
      setNotifications(res.data?.notifications || []);
    } catch (err) {
      console.error("Failed to load notifications:", err);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    if (activeTab === "Unread") return notifications.filter((n) => !n.isRead);
    if (activeTab === "Read") return notifications.filter((n) => n.isRead);
    return notifications;
  }, [notifications, activeTab]);

  const handleOpenNotification = async (item) => {
    const token = localStorage.getItem("token");
    if (token && !item.isRead) {
      try {
        await axios.patch(`${API_BASE}/notifications/${item._id}/read`, null, {
          params: { token },
          data: { token },
        });
        setNotifications((prev) =>
          prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
        );
      } catch (_) {
        // Ignore error and still navigate
      }
    }

    if (item.link) {
      router.push(item.link);
    }
  };

  const handleMarkAllRead = async () => {
    const token = localStorage.getItem("token");
    if (!token || unreadCount === 0) return;

    setMarkingAll(true);
    try {
      await axios.patch(`${API_BASE}/notifications/read-all`, null, {
        params: { token },
        data: { token },
      });
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (_) {
      // Ignore error
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <UserLayout>
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <span className={styles.badge}>Activity Center</span>
            <h1 className={styles.title}>Notifications</h1>
            <p className={styles.subtitle}>
              Stay updated on likes, comments, connections, and job applications.
            </p>
          </div>

          <div className={styles.headerRight}>
            <span className={styles.countPill}>{unreadCount} Unread</span>
            {unreadCount > 0 && (
              <button
                type="button"
                disabled={markingAll}
                onClick={handleMarkAllRead}
                className={styles.markAllBtn}
              >
                {markingAll ? "Updating..." : "Mark all as read"}
              </button>
            )}
          </div>
        </div>

        <div className={styles.filterRow}>
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`${styles.filterBtn} ${
                activeTab === tab ? styles.filterBtnActive : ""
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {loading ? (
          <div className={styles.emptyCard}>Loading notifications...</div>
        ) : filteredNotifications.length === 0 ? (
          <div className={styles.emptyCard}>
            No {activeTab.toLowerCase()} notifications right now.
          </div>
        ) : (
          <div className={styles.list}>
            {filteredNotifications.map((item) => (
              <button
                key={item._id}
                type="button"
                onClick={() => handleOpenNotification(item)}
                className={`${styles.card} ${!item.isRead ? styles.unreadCard : ""}`}
              >
                <div className={styles.cardTop}>
                  <span className={styles.cardTitle}>{item.title}</span>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.45rem" }}>
                    {item.createdAt && (
                      <span className={styles.timeText}>
                        {formatTimeAgo(item.createdAt)}
                      </span>
                    )}
                    {!item.isRead && <span className={styles.newTag}>New</span>}
                  </div>
                </div>
                <p className={styles.cardMessage}>{item.message}</p>
              </button>
            ))}
          </div>
        )}
      </div>
    </UserLayout>
  );
}