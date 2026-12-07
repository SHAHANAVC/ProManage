import api from "../api";

export const NOTIFICATION_PERMISSION_UPDATED_EVENT = "promanage:notification-permission-updated";
export const OPEN_NOTIFICATION_MODAL_EVENT = "promanage:open-notification-modal";

const STORAGE_KEY_PREFIX = "promanage_notif_pref_";
const PUSH_SYNC_SESSION_KEY = "promanage_push_synced_endpoint";

let pendingSyncPromise = null;

export function isNotificationSupported() {
  return typeof window !== "undefined" && "Notification" in window;
}

export function isPushSupported() {
  return (
    isNotificationSupported() &&
    typeof navigator !== "undefined" &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

export function getBrowserNotificationPermission() {
  if (!isNotificationSupported()) {
    return "unsupported";
  }
  return Notification.permission;
}

export function getUserNotificationIdentifier(user) {
  if (!user) return null;
  return user._id || user.id || user.email || null;
}

export function getUserNotificationKey(user) {
  const identifier = getUserNotificationIdentifier(user);
  return identifier ? `${STORAGE_KEY_PREFIX}${identifier}` : null;
}

export function getStoredNotificationChoice(user) {
  const key = getUserNotificationKey(user);
  if (!key) return null;

  try {
    return localStorage.getItem(key);
  } catch (err) {
    console.error("Failed to read notification preference from localStorage:", err);
    return null;
  }
}

export function saveNotificationChoice(user, status) {
  const key = getUserNotificationKey(user);
  if (!key) return;

  try {
    localStorage.setItem(key, status);
  } catch (err) {
    console.error("Failed to save notification preference to localStorage:", err);
  }
}

export function shouldShowFirstLoginNotificationPrompt(user) {
  if (!user || !isNotificationSupported()) {
    return false;
  }

  const browserPermission = getBrowserNotificationPermission();
  if (browserPermission === "granted") {
    if (getStoredNotificationChoice(user) !== "granted") {
      saveNotificationChoice(user, "granted");
    }
    return false;
  }

  const storedChoice = getStoredNotificationChoice(user);
  if (storedChoice === "granted" || storedChoice === "dismissed" || storedChoice === "denied") {
    return false;
  }

  return true;
}

export function dispatchNotificationPermissionUpdated() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(NOTIFICATION_PERMISSION_UPDATED_EVENT));
}

export function openNotificationPermissionModal(mode = "auto") {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(OPEN_NOTIFICATION_MODAL_EVENT, {
      detail: { mode },
    })
  );
}

export function urlBase64ToUint8Array(base64String) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);

  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function registerServiceWorker() {
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }

  try {
    const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
    await navigator.serviceWorker.ready;
    return registration;
  } catch (err) {
    console.error("Service Worker registration failed:", err);
    return null;
  }
}

export function clearPushSyncCache() {
  try {
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.removeItem(PUSH_SYNC_SESSION_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export async function syncBrowserPushSubscription(user, { force = false } = {}) {
  if (!user || !isPushSupported()) {
    return { subscribed: false, skipped: true };
  }

  if (Notification.permission !== "granted") {
    return { subscribed: false, skipped: true };
  }

  const userIdentifier = getUserNotificationIdentifier(user);
  if (!userIdentifier) {
    return { subscribed: false, skipped: true };
  }

  if (pendingSyncPromise && !force) {
    return pendingSyncPromise;
  }

  const runSync = async () => {
    try {
      const registration = await registerServiceWorker();
      if (!registration || !registration.pushManager) {
        return { subscribed: false, skipped: true };
      }

      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        const keyRes = await api.get("/notifications/push/public-key");
        const publicKey = keyRes?.data?.publicKey;
        if (!publicKey) {
          return { subscribed: false, skipped: true };
        }

        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        });
      }

      const serialized =
        typeof subscription.toJSON === "function" ? subscription.toJSON() : subscription;
      const endpoint = serialized?.endpoint || subscription?.endpoint;
      if (!endpoint) {
        return { subscribed: false };
      }

      const syncMarker = `${userIdentifier}:${endpoint}`;
      try {
        if (!force && typeof sessionStorage !== "undefined") {
          const lastSynced = sessionStorage.getItem(PUSH_SYNC_SESSION_KEY);
          if (lastSynced === syncMarker) {
            return { subscribed: true, cached: true, endpoint };
          }
        }
      } catch {
        // Ignore sessionStorage read errors
      }

      await api.post("/notifications/push/subscribe", { subscription: serialized });

      try {
        if (typeof sessionStorage !== "undefined") {
          sessionStorage.setItem(PUSH_SYNC_SESSION_KEY, syncMarker);
        }
      } catch {
        // Ignore sessionStorage write errors
      }

      return { subscribed: true, endpoint };
    } catch (err) {
      console.error("Failed to sync Web Push subscription:", err);
      return { subscribed: false, error: err?.message };
    } finally {
      pendingSyncPromise = null;
    }
  };

  pendingSyncPromise = runSync();
  return pendingSyncPromise;
}

export async function unsubscribeBrowserPush() {
  clearPushSyncCache();

  if (!isPushSupported()) {
    return { removed: false, skipped: true };
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration("/");
    const subscription = await registration?.pushManager?.getSubscription();
    if (!subscription?.endpoint) {
      return { removed: false };
    }

    await api.delete("/notifications/push/unsubscribe", {
      data: { endpoint: subscription.endpoint },
    });

    return { removed: true };
  } catch (err) {
    console.error("Failed to remove Web Push subscription on logout:", err);
    return { removed: false, error: err?.message };
  }
}
