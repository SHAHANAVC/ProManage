import React, { useEffect, useState } from "react";
import { Modal, Button } from "react-bootstrap";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import {
  NOTIFICATION_PERMISSION_UPDATED_EVENT,
  OPEN_NOTIFICATION_MODAL_EVENT,
  dispatchNotificationPermissionUpdated,
  getBrowserNotificationPermission,
  isNotificationSupported,
  saveNotificationChoice,
  shouldShowFirstLoginNotificationPrompt,
  syncBrowserPushSubscription,
} from "../utils/notificationPermission";

const isPublicRoute = (pathname) => {
  return (
    pathname === "/" ||
    pathname === "/internship-register" ||
    pathname.startsWith("/verify-certificate")
  );
};

function NotificationPermissionModal() {
  const { auth } = useAuth();
  const { theme } = useTheme();
  const location = useLocation();

  const [show, setShow] = useState(false);
  const [viewState, setViewState] = useState("prompt"); // "prompt" | "success" | "denied"
  const [requesting, setRequesting] = useState(false);

  const user = auth?.user;
  const isAuthenticated = Boolean(user && auth?.token && !auth?.loading);
  const userKey = user?._id || user?.id || user?.email || "";

  useEffect(() => {
    if (!isAuthenticated || isPublicRoute(location.pathname)) {
      setShow(false);
      return;
    }

    if (getBrowserNotificationPermission() === "granted") {
      syncBrowserPushSubscription(user);
    }

    if (shouldShowFirstLoginNotificationPrompt(user)) {
      const currentPermission = getBrowserNotificationPermission();
      setViewState(currentPermission === "denied" ? "denied" : "prompt");
      setShow(true);
    }
  }, [isAuthenticated, userKey, location.pathname, user]);

  useEffect(() => {
    const handleOpenModal = (event) => {
      if (!isAuthenticated || !isNotificationSupported()) return;

      const requestedMode = event?.detail?.mode || "auto";
      const currentPermission = getBrowserNotificationPermission();

      if (requestedMode === "success") {
        setViewState("success");
        setShow(true);
        return;
      }

      if (requestedMode === "denied" || currentPermission === "denied") {
        setViewState("denied");
        setShow(true);
        return;
      }

      if (currentPermission === "granted") {
        saveNotificationChoice(user, "granted");
        dispatchNotificationPermissionUpdated();
        setShow(false);
        return;
      }

      setViewState("prompt");
      setShow(true);
    };

    const handlePermissionSync = () => {
      if (!isAuthenticated || !isNotificationSupported()) return;
      const currentPermission = getBrowserNotificationPermission();
      if (currentPermission === "granted" && viewState === "prompt") {
        saveNotificationChoice(user, "granted");
        setShow(false);
      }
    };

    window.addEventListener(OPEN_NOTIFICATION_MODAL_EVENT, handleOpenModal);
    window.addEventListener(NOTIFICATION_PERMISSION_UPDATED_EVENT, handlePermissionSync);

    return () => {
      window.removeEventListener(OPEN_NOTIFICATION_MODAL_EVENT, handleOpenModal);
      window.removeEventListener(NOTIFICATION_PERMISSION_UPDATED_EVENT, handlePermissionSync);
    };
  }, [isAuthenticated, user, viewState]);

  const handleEnableNotifications = async () => {
    if (!isNotificationSupported()) {
      setShow(false);
      return;
    }

    if (Notification.permission === "denied") {
      saveNotificationChoice(user, "denied");
      dispatchNotificationPermissionUpdated();
      setViewState("denied");
      return;
    }

    if (Notification.permission === "granted") {
      saveNotificationChoice(user, "granted");
      await syncBrowserPushSubscription(user, { force: true });
      dispatchNotificationPermissionUpdated();
      setViewState("success");
      return;
    }

    setRequesting(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission === "granted") {
        saveNotificationChoice(user, "granted");
        await syncBrowserPushSubscription(user, { force: true });
        dispatchNotificationPermissionUpdated();
        setViewState("success");
      } else if (permission === "denied") {
        saveNotificationChoice(user, "denied");
        dispatchNotificationPermissionUpdated();
        setViewState("denied");
      } else {
        // User dismissed the browser prompt without selecting Allow or Block
        saveNotificationChoice(user, "dismissed");
        dispatchNotificationPermissionUpdated();
        setShow(false);
      }
    } catch (err) {
      console.error("Failed to request browser notification permission:", err);
    } finally {
      setRequesting(false);
    }
  };

  const handleNotNow = () => {
    if (viewState === "prompt") {
      saveNotificationChoice(user, "dismissed");
      dispatchNotificationPermissionUpdated();
    } else if (viewState === "denied") {
      saveNotificationChoice(user, "denied");
      dispatchNotificationPermissionUpdated();
    }
    setShow(false);
  };

  const isLight = theme === "light";

  return (
    <Modal
      show={show}
      onHide={handleNotNow}
      centered
      backdrop="static"
      keyboard={!requesting}
      data-bs-theme={theme}
      contentClassName="border-0"
      aria-labelledby="notification-permission-modal-title"
    >
      <Modal.Body
        className="p-4 p-sm-4 text-center position-relative"
        style={{
          background: "var(--modal-bg)",
          color: "var(--text-primary)",
          borderRadius: "20px",
        }}
      >
        <button
          type="button"
          className="btn-close position-absolute"
          aria-label="Close"
          disabled={requesting}
          onClick={handleNotNow}
          style={{ top: "16px", right: "16px" }}
        />

        {viewState === "prompt" && (
          <>
            <div
              className="mx-auto mb-3 d-flex align-items-center justify-content-center rounded-circle"
              style={{
                width: "68px",
                height: "68px",
                background: "linear-gradient(135deg, #2563eb 0%, #00b4d8 100%)",
                boxShadow: "0 10px 25px rgba(37, 99, 235, 0.35)",
                color: "#ffffff",
              }}
            >
              <i className="bi bi-bell-fill" style={{ fontSize: "1.85rem" }} aria-hidden="true" />
            </div>

            <h4
              id="notification-permission-modal-title"
              className="fw-bold mb-2"
              style={{ color: "var(--text-primary)" }}
            >
              Enable Notifications
            </h4>

            <p
              className="mb-4 px-1 px-sm-2"
              style={{
                color: "var(--text-secondary)",
                fontSize: "0.95rem",
                lineHeight: 1.55,
              }}
            >
              Stay updated with ProManage! Get instant notifications about new tasks, payments,
              project updates and messages.
            </p>

            <div className="d-flex flex-column flex-sm-row gap-2 justify-content-center">
              <Button
                variant="primary"
                onClick={handleEnableNotifications}
                disabled={requesting}
                className="px-4 py-2 fw-semibold rounded-3 order-1 order-sm-2"
                style={{
                  background: "linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)",
                  border: "none",
                }}
              >
                <i className="bi bi-bell-fill me-2" aria-hidden="true" />
                {requesting ? "Requesting..." : "Enable Notifications"}
              </Button>

              <Button
                variant={isLight ? "outline-secondary" : "outline-light"}
                onClick={handleNotNow}
                disabled={requesting}
                className="px-4 py-2 fw-medium rounded-3 order-2 order-sm-1"
              >
                Not Now
              </Button>
            </div>
          </>
        )}

        {viewState === "success" && (
          <>
            <div
              className="mx-auto mb-3 d-flex align-items-center justify-content-center rounded-circle"
              style={{
                width: "68px",
                height: "68px",
                background: "linear-gradient(135deg, #10b981 0%, #059669 100%)",
                boxShadow: "0 10px 25px rgba(16, 185, 129, 0.35)",
                color: "#ffffff",
              }}
            >
              <i className="bi bi-check-lg" style={{ fontSize: "2rem" }} aria-hidden="true" />
            </div>

            <h4
              id="notification-permission-modal-title"
              className="fw-bold mb-2"
              style={{ color: "var(--text-primary)" }}
            >
              Notifications Enabled
            </h4>

            <p
              className="mb-4 px-1 px-sm-2"
              style={{
                color: "var(--text-secondary)",
                fontSize: "0.95rem",
                lineHeight: 1.55,
              }}
            >
              You&apos;re all set! ProManage browser notifications are now enabled for your account.
            </p>

            <Button
              variant="success"
              onClick={() => setShow(false)}
              className="px-5 py-2 fw-semibold rounded-3"
            >
              Done
            </Button>
          </>
        )}

        {viewState === "denied" && (
          <>
            <div
              className="mx-auto mb-3 d-flex align-items-center justify-content-center rounded-circle"
              style={{
                width: "68px",
                height: "68px",
                background: "linear-gradient(135deg, #f59e0b 0%, #d97706 100%)",
                boxShadow: "0 10px 25px rgba(245, 158, 11, 0.3)",
                color: "#ffffff",
              }}
            >
              <i className="bi bi-bell-slash-fill" style={{ fontSize: "1.75rem" }} aria-hidden="true" />
            </div>

            <h4
              id="notification-permission-modal-title"
              className="fw-bold mb-2"
              style={{ color: "var(--text-primary)" }}
            >
              Notifications Blocked
            </h4>

            <p
              className="mb-3 px-1 px-sm-2"
              style={{
                color: "var(--text-secondary)",
                fontSize: "0.92rem",
                lineHeight: 1.55,
              }}
            >
              Browser notification permission is currently denied. To receive instant updates, please
              enable notifications from your browser site settings.
            </p>

            <div
              className="text-start p-3 rounded-3 mb-4 small"
              style={{
                background: isLight ? "#f8fafc" : "rgba(255, 255, 255, 0.06)",
                border: "1px solid var(--card-border)",
                color: "var(--text-secondary)",
              }}
            >
              <div className="fw-semibold mb-1" style={{ color: "var(--text-primary)" }}>
                How to enable in Chrome / Edge:
              </div>
              <ol className="mb-0 ps-3">
                <li>Click the site settings icon next to the URL in your browser address bar.</li>
                <li>Open <strong>Site settings</strong> (or <strong>Permissions</strong>).</li>
                <li>Set <strong>Notifications</strong> to <strong>Allow</strong>, then refresh the page.</li>
              </ol>
            </div>

            <Button
              variant={isLight ? "primary" : "outline-light"}
              onClick={handleNotNow}
              className="px-4 py-2 fw-semibold rounded-3"
            >
              Got It
            </Button>
          </>
        )}
      </Modal.Body>
    </Modal>
  );
}

export default NotificationPermissionModal;
