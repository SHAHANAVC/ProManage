import React from "react";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { MemoryRouter } from "react-router-dom";
import NotificationPermissionModal from "./NotificationPermissionModal";
import { ThemeProvider } from "../context/ThemeContext";
import { openNotificationPermissionModal } from "../utils/notificationPermission";
import api from "../api";

const mockAuthState = {
  auth: {
    user: { _id: "user-123", name: "Test Admin", role: "admin", email: "admin@promanage.test" },
    token: "mock-jwt-token",
    loading: false,
  },
};

vi.mock("../context/AuthContext", () => ({
  useAuth: () => mockAuthState,
}));

vi.mock("../api", () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

describe("NotificationPermissionModal", () => {
  const originalNotification = window.Notification;
  const originalServiceWorker = navigator.serviceWorker;
  const originalPushManager = window.PushManager;

  const setupNotificationMock = (initialPermission = "default", requestResult = "granted") => {
    let currentPermission = initialPermission;
    const requestPermission = vi.fn().mockImplementation(async () => {
      currentPermission = requestResult;
      return requestResult;
    });

    const MockNotification = vi.fn();
    Object.defineProperty(MockNotification, "permission", {
      configurable: true,
      get: () => currentPermission,
    });
    MockNotification.requestPermission = requestPermission;

    Object.defineProperty(window, "Notification", {
      configurable: true,
      writable: true,
      value: MockNotification,
    });

    return { requestPermission };
  };

  const setupPushMocks = () => {
    const mockSubscription = {
      endpoint: "https://fcm.googleapis.com/fcm/send/test-sub-1",
      expirationTime: null,
      toJSON: () => ({
        endpoint: "https://fcm.googleapis.com/fcm/send/test-sub-1",
        expirationTime: null,
        keys: { p256dh: "mock-p256dh", auth: "mock-auth" },
      }),
    };

    const subscribeMock = vi.fn().mockResolvedValue(mockSubscription);
    const getSubscriptionMock = vi.fn().mockResolvedValue(null);
    const registration = {
      pushManager: {
        getSubscription: getSubscriptionMock,
        subscribe: subscribeMock,
      },
    };
    const registerMock = vi.fn().mockResolvedValue(registration);

    Object.defineProperty(window, "PushManager", {
      configurable: true,
      writable: true,
      value: function PushManager() {},
    });

    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      writable: true,
      value: {
        register: registerMock,
        ready: Promise.resolve(registration),
        getRegistration: vi.fn().mockResolvedValue(registration),
      },
    });

    // Valid URL-safe base64 65-byte uncompressed key stub
    const validKey = "BEl62iUYgUivxIkv69yViEuiBIa-Ib9-SkvMeAtA3LFgDzkrxZJjSgSnfckjBJuBkr3qBUYIHBQFLXYp5Nksh8U";
    api.get.mockResolvedValue({ data: { success: true, publicKey: validKey } });
    api.post.mockResolvedValue({ data: { success: true } });

    return { registerMock, subscribeMock, mockSubscription };
  };

  const renderModal = (initialRoute = "/admin") => {
    return render(
      <MemoryRouter initialEntries={[initialRoute]}>
        <ThemeProvider>
          <NotificationPermissionModal />
        </ThemeProvider>
      </MemoryRouter>
    );
  };

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    vi.clearAllMocks();
    mockAuthState.auth = {
      user: { _id: "user-123", name: "Test Admin", role: "admin", email: "admin@promanage.test" },
      token: "mock-jwt-token",
      loading: false,
    };
  });

  afterEach(() => {
    Object.defineProperty(window, "Notification", {
      configurable: true,
      writable: true,
      value: originalNotification,
    });
    Object.defineProperty(navigator, "serviceWorker", {
      configurable: true,
      writable: true,
      value: originalServiceWorker,
    });
    Object.defineProperty(window, "PushManager", {
      configurable: true,
      writable: true,
      value: originalPushManager,
    });
    vi.restoreAllMocks();
  });

  it("shows the popup after first login on dashboard routes and never auto-calls requestPermission", () => {
    const { requestPermission } = setupNotificationMock("default");
    renderModal("/admin");

    expect(screen.getByRole("heading", { name: "Enable Notifications" })).toBeInTheDocument();
    expect(
      screen.getByText(
        "Stay updated with ProManage! Get instant notifications about new tasks, payments, project updates and messages."
      )
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Enable Notifications/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Not Now/i })).toBeInTheDocument();
    expect(requestPermission).not.toHaveBeenCalled();
  });

  it("does not show on public login route", () => {
    setupNotificationMock("default");
    renderModal("/");

    expect(screen.queryByRole("heading", { name: "Enable Notifications" })).not.toBeInTheDocument();
  });

  it("handles all user roles", () => {
    setupNotificationMock("default");

    const roles = [
      { role: "superAdmin", route: "/superadmin", id: "u-sa" },
      { role: "admin", route: "/admin", id: "u-admin" },
      { role: "staff", route: "/staff", id: "u-staff" },
      { role: "teamlead", route: "/teamlead", id: "u-tl" },
      { role: "administrative", route: "/administrative", id: "u-adm" },
    ];

    for (const entry of roles) {
      mockAuthState.auth = {
        user: { _id: entry.id, name: entry.role, role: entry.role },
        token: "mock-token",
        loading: false,
      };
      const { unmount } = renderModal(entry.route);
      expect(screen.getByRole("heading", { name: "Enable Notifications" })).toBeInTheDocument();
      unmount();
    }
  });

  it("calls Notification.requestPermission() on button click, subscribes PushManager, and shows success when granted", async () => {
    const { requestPermission } = setupNotificationMock("default", "granted");
    const { registerMock, subscribeMock, mockSubscription } = setupPushMocks();
    renderModal("/staff");

    fireEvent.click(screen.getByRole("button", { name: /Enable Notifications/i }));

    expect(requestPermission).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Notifications Enabled" })).toBeInTheDocument();
    });

    expect(localStorage.getItem("promanage_notif_pref_user-123")).toBe("granted");
    expect(registerMock).toHaveBeenCalledWith("/sw.js", { scope: "/" });
    expect(api.get).toHaveBeenCalledWith("/notifications/push/public-key");
    expect(subscribeMock).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith("/notifications/push/subscribe", {
      subscription: mockSubscription.toJSON(),
    });
  });

  it("explains browser site settings when permission is denied on prompt", async () => {
    const { requestPermission } = setupNotificationMock("default", "denied");
    renderModal("/teamlead");

    fireEvent.click(screen.getByRole("button", { name: /Enable Notifications/i }));

    expect(requestPermission).toHaveBeenCalledTimes(1);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Notifications Blocked" })).toBeInTheDocument();
    });

    expect(screen.getByText(/browser site settings/i)).toBeInTheDocument();
    expect(localStorage.getItem("promanage_notif_pref_user-123")).toBe("denied");
  });

  it("remembers Not Now choice and does not ask again on next login", async () => {
    setupNotificationMock("default");
    const { unmount } = renderModal("/administrative");

    fireEvent.click(screen.getByRole("button", { name: /Not Now/i }));

    expect(localStorage.getItem("promanage_notif_pref_user-123")).toBe("dismissed");

    await waitFor(() => {
      expect(screen.queryByRole("heading", { name: "Enable Notifications" })).not.toBeInTheDocument();
    });

    unmount();

    // Simulate logging in again
    renderModal("/administrative");
    expect(screen.queryByRole("heading", { name: "Enable Notifications" })).not.toBeInTheDocument();
  });

  it("does not show popup if browser permission is already granted and still syncs push subscription", async () => {
    const { requestPermission } = setupNotificationMock("granted");
    const { registerMock, subscribeMock } = setupPushMocks();
    renderModal("/superadmin");

    expect(screen.queryByRole("heading", { name: "Enable Notifications" })).not.toBeInTheDocument();
    expect(requestPermission).not.toHaveBeenCalled();

    await waitFor(() => {
      expect(registerMock).toHaveBeenCalledWith("/sw.js", { scope: "/" });
      expect(subscribeMock).toHaveBeenCalledTimes(1);
      expect(api.post).toHaveBeenCalledWith(
        "/notifications/push/subscribe",
        expect.objectContaining({ subscription: expect.any(Object) })
      );
    });
  });

  it("can be opened again from the dashboard after clicking Not Now", async () => {
    setupNotificationMock("default");
    localStorage.setItem("promanage_notif_pref_user-123", "dismissed");
    renderModal("/admin");

    expect(screen.queryByRole("heading", { name: "Enable Notifications" })).not.toBeInTheDocument();

    act(() => {
      openNotificationPermissionModal("auto");
    });

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "Enable Notifications" })).toBeInTheDocument();
    });
  });
});
