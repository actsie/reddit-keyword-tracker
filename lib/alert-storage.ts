import { Alert, AlertNotification } from './alert-types';

// Client-side storage utilities for alerts and notifications
const ALERTS_STORAGE_KEY = 'reddit-tracker-alerts';
const NOTIFICATIONS_STORAGE_KEY = 'reddit-tracker-notifications';

export const alertStorage = {
  // Get all alerts
  getAlerts: (): Alert[] => {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem(ALERTS_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  },

  // Get single alert by ID
  getAlert: (id: string): Alert | null => {
    const alerts = alertStorage.getAlerts();
    return alerts.find(alert => alert.id === id) || null;
  },

  // Save alert (create or update)
  saveAlert: (alert: Alert): void => {
    const alerts = alertStorage.getAlerts();
    const index = alerts.findIndex(a => a.id === alert.id);

    if (index >= 0) {
      alerts[index] = alert;
    } else {
      alerts.push(alert);
    }

    localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(alerts));
  },

  // Delete alert
  deleteAlert: (id: string): boolean => {
    const alerts = alertStorage.getAlerts();
    const filtered = alerts.filter(alert => alert.id !== id);

    if (filtered.length === alerts.length) {
      return false; // Alert not found
    }

    localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(filtered));
    return true;
  },

  // Clear all alerts
  clearAlerts: (): void => {
    localStorage.removeItem(ALERTS_STORAGE_KEY);
  },
};

export const notificationStorage = {
  // Get all notifications
  getNotifications: (): AlertNotification[] => {
    if (typeof window === 'undefined') return [];
    const data = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  },

  // Get unread count
  getUnreadCount: (): number => {
    const notifications = notificationStorage.getNotifications();
    return notifications.filter(n => !n.read).length;
  },

  // Add notification
  addNotification: (notification: AlertNotification): void => {
    const notifications = notificationStorage.getNotifications();
    notifications.unshift(notification); // Add to beginning

    // Keep only last 100 notifications
    const trimmed = notifications.slice(0, 100);

    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(trimmed));
  },

  // Mark notification as read
  markAsRead: (id: string): void => {
    const notifications = notificationStorage.getNotifications();
    const notification = notifications.find(n => n.id === id);

    if (notification) {
      notification.read = true;
      localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications));
    }
  },

  // Mark all as read
  markAllAsRead: (): void => {
    const notifications = notificationStorage.getNotifications();
    notifications.forEach(n => n.read = true);
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifications));
  },

  // Delete notification
  deleteNotification: (id: string): void => {
    const notifications = notificationStorage.getNotifications();
    const filtered = notifications.filter(n => n.id !== id);
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(filtered));
  },

  // Clear all notifications
  clearNotifications: (): void => {
    localStorage.removeItem(NOTIFICATIONS_STORAGE_KEY);
  },
};
