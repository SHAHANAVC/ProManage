import React, { useState, useEffect } from 'react';
import { Dropdown, Badge, Button } from 'react-bootstrap';
import api from '../api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
  NOTIFICATION_PERMISSION_UPDATED_EVENT,
  dispatchNotificationPermissionUpdated,
  getBrowserNotificationPermission,
  isNotificationSupported,
  openNotificationPermissionModal,
  saveNotificationChoice,
  syncBrowserPushSubscription,
} from '../utils/notificationPermission';

const NotificationDropdown = ({ onNavigate, className = "" }) => {
  const { auth } = useAuth();
  const { theme } = useTheme();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [show, setShow] = useState(false);
  const [browserPermission, setBrowserPermission] = useState(() => getBrowserNotificationPermission());

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      setNotifications(res.data.notifications || []);
      setUnreadCount(res.data.unreadCount || 0);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll every 30 seconds for new notifications
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const syncPermission = () => {
      setBrowserPermission(getBrowserNotificationPermission());
    };

    window.addEventListener(NOTIFICATION_PERMISSION_UPDATED_EVENT, syncPermission);
    window.addEventListener('focus', syncPermission);

    return () => {
      window.removeEventListener(NOTIFICATION_PERMISSION_UPDATED_EVENT, syncPermission);
      window.removeEventListener('focus', syncPermission);
    };
  }, []);

  const handleEnableBrowserNotifications = async (e) => {
    e.stopPropagation();
    if (!isNotificationSupported()) return;

    if (Notification.permission === 'denied') {
      setShow(false);
      openNotificationPermissionModal('denied');
      return;
    }

    if (Notification.permission === 'granted') {
      setBrowserPermission('granted');
      saveNotificationChoice(auth?.user, 'granted');
      await syncBrowserPushSubscription(auth?.user, { force: true });
      dispatchNotificationPermissionUpdated();
      return;
    }

    try {
      const result = await Notification.requestPermission();
      setBrowserPermission(result);

      if (result === 'granted') {
        saveNotificationChoice(auth?.user, 'granted');
        await syncBrowserPushSubscription(auth?.user, { force: true });
        dispatchNotificationPermissionUpdated();
        setShow(false);
        openNotificationPermissionModal('success');
      } else if (result === 'denied') {
        saveNotificationChoice(auth?.user, 'denied');
        dispatchNotificationPermissionUpdated();
        setShow(false);
        openNotificationPermissionModal('denied');
      }
    } catch (err) {
      console.error('Error requesting notification permission:', err);
    }
  };

  const handleMarkAllRead = async (e) => {
    e.stopPropagation();
    try {
      await api.put('/notifications/read-all');
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (err) {
      console.error('Error marking all as read:', err);
    }
  };

  const handleItemClick = async (notif) => {
    setShow(false);
    if (!notif.isRead) {
      try {
        await api.put(`/notifications/${notif._id}/read`);
        setUnreadCount(prev => Math.max(0, prev - 1));
        setNotifications(prev => prev.map(n => n._id === notif._id ? { ...n, isRead: true } : n));
      } catch (err) {
        console.error('Error marking notification as read:', err);
      }
    }

    if (notif.link && onNavigate) {
      onNavigate(notif.link);
    }
  };

  const handleClearAll = async (e) => {
    e.stopPropagation();
    try {
      await api.delete('/notifications/clear');
      setNotifications([]);
      setUnreadCount(0);
    } catch (err) {
      console.error('Error clearing notifications:', err);
    }
  };

  const getIcon = (type) => {
    switch (type) {
      case 'birthday': return '🎂';
      case 'task': return '📋';
      case 'client':
      case 'project': return '🏢';
      case 'payment': return '💰';
      case 'student': return '🎓';
      case 'staff': return '👥';
      case 'certificate': return '🏆';
      case 'audit': return '📝';
      default: return '🔔';
    }
  };

  const formatTime = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <Dropdown 
      align="end" 
      show={show} 
      onToggle={(isOpen) => setShow(isOpen)}
      className={`d-inline-block ${className}`}
    >
      <Dropdown.Toggle 
        variant="link" 
        id="dropdown-notification" 
        className="p-0 text-light border-0 position-relative shadow-none no-caret"
        style={{ background: 'none', textDecoration: 'none' }}
      >
        <div 
          className="notification-bell-btn position-relative d-flex align-items-center justify-content-center" 
          style={{ 
            width: '40px', 
            height: '40px', 
            borderRadius: '50%', 
            background: 'var(--card-bg)', 
            border: '1px solid var(--card-border)',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.08)',
            transition: 'all 0.3s ease'
          }}
        >
          <i 
            className="bi bi-bell-fill" 
            style={{ 
              fontSize: '1.15rem', 
              color: unreadCount > 0 ? '#00b4d8' : 'var(--text-primary)' 
            }}
          ></i>
          {unreadCount > 0 && (
            <span 
              className="position-absolute translate-middle p-1 rounded-circle"
              style={{ 
                top: '6px', 
                right: '-2px', 
                width: '10px', 
                height: '10px',
                backgroundColor: '#b91c1c',
                border: '1.5px solid var(--card-bg, #ffffff)',
                boxShadow: '0 0 4px rgba(185, 28, 28, 0.6)'
              }}
            >
              <span className="visually-hidden">New notifications</span>
            </span>
          )}
        </div>
      </Dropdown.Toggle>

      <Dropdown.Menu 
        className="notification-dropdown-menu p-0 shadow-lg rounded-3 overflow-hidden" 
        style={{ width: '320px', maxWidth: '90vw', zIndex: 1060 }}
      >
        {/* Header */}
        <div className="p-3 border-bottom border-secondary d-flex justify-content-between align-items-center bg-dark">
          <div className="d-flex align-items-center gap-2">
            <h6 className="mb-0 fw-bold text-white">Notifications</h6>
            {unreadCount > 0 && (
              <Badge bg="danger" pill style={{ fontSize: '0.65rem' }}>{unreadCount} new</Badge>
            )}
          </div>
          {notifications.length > 0 && (
            <Button 
              variant="link" 
              className="p-0 text-info text-decoration-none small" 
              style={{ fontSize: '0.75rem' }} 
              onClick={handleMarkAllRead}
            >
              Mark all as read
            </Button>
          )}
        </div>

        {/* Browser Notification Permission Bar (when not granted) */}
        {isNotificationSupported() && browserPermission !== 'granted' && (
          <div
            className="px-3 py-2 border-bottom border-secondary d-flex align-items-center justify-content-between gap-2"
            style={{
              background: theme === 'light'
                ? (browserPermission === 'denied' ? '#fffbeb' : '#eff6ff')
                : (browserPermission === 'denied' ? 'rgba(245, 158, 11, 0.12)' : 'rgba(37, 99, 235, 0.14)'),
            }}
          >
            <div className="d-flex align-items-center gap-2 overflow-hidden">
              <i
                className={`bi ${browserPermission === 'denied' ? 'bi-bell-slash-fill text-warning' : 'bi-bell-fill text-info'}`}
                style={{ fontSize: '0.9rem', flexShrink: 0 }}
              ></i>
              <span
                className="small text-truncate"
                style={{
                  fontSize: '0.75rem',
                  color: 'var(--text-primary)',
                }}
              >
                {browserPermission === 'denied'
                  ? 'Browser alerts blocked'
                  : 'Browser alerts are off'}
              </span>
            </div>
            <Button
              size="sm"
              variant={browserPermission === 'denied' ? 'outline-warning' : 'primary'}
              onClick={handleEnableBrowserNotifications}
              className="py-1 px-2 flex-shrink-0"
              style={{ fontSize: '0.72rem', fontWeight: 600 }}
            >
              {browserPermission === 'denied' ? 'How to enable' : 'Enable'}
            </Button>
          </div>
        )}

        {/* Notifications List */}
        <div style={{ maxHeight: '340px', overflowY: 'auto' }}>
          {notifications.length === 0 ? (
            <div className="p-4 text-center text-muted">
              <i className="bi bi-bell-slash display-6 d-block mb-2 opacity-50"></i>
              <small>No notifications yet</small>
            </div>
          ) : (
            notifications.map((notif) => (
              <div 
                key={notif._id} 
                className={`p-3 border-bottom border-secondary border-opacity-25 cursor-pointer position-relative notification-item ${!notif.isRead ? 'bg-secondary bg-opacity-10' : ''}`}
                onClick={() => handleItemClick(notif)}
                style={{ cursor: 'pointer', transition: 'background 0.2s' }}
              >
                <div className="d-flex align-items-start gap-2.5">
                  <span style={{ fontSize: '1.25rem', lineHeight: 1 }}>{getIcon(notif.type)}</span>
                  <div className="flex-grow-1 overflow-hidden">
                    <div className="d-flex justify-content-between align-items-baseline gap-1">
                      <h6 className={`mb-1 text-truncate ${!notif.isRead ? 'fw-bold text-white' : 'text-light opacity-90'}`} style={{ fontSize: '0.825rem' }}>
                        {notif.title}
                      </h6>
                      <small className="text-muted text-nowrap" style={{ fontSize: '0.65rem' }}>{formatTime(notif.createdAt)}</small>
                    </div>
                    <p className="mb-0 text-light opacity-75 small text-wrap" style={{ fontSize: '0.75rem', lineHeight: 1.3 }}>
                      {notif.message}
                    </p>
                  </div>
                  {!notif.isRead && (
                    <span className="p-1 bg-info rounded-circle flex-shrink-0 mt-1" style={{ width: '6px', height: '6px' }}></span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {notifications.length > 0 && (
          <div className="p-2 border-top border-secondary text-center bg-dark">
            <Button 
              variant="link" 
              className="text-muted text-decoration-none p-0 small" 
              style={{ fontSize: '0.75rem' }} 
              onClick={handleClearAll}
            >
              Clear all notifications
            </Button>
          </div>
        )}
      </Dropdown.Menu>
    </Dropdown>
  );
};

export default NotificationDropdown;
