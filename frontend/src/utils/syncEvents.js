/**
 * Financial Synchronization Events Utility
 * 
 * Provides unified cross-component and cross-tab reactive synchronization
 * for payments, operational expenses, transfers, and cash flow statements.
 */

const SYNC_CHANNEL_NAME = "promanage_financial_sync";

// BroadcastChannel instance for cross-browser-tab communication
let broadcastChannel = null;
if (typeof window !== "undefined" && "BroadcastChannel" in window) {
  try {
    broadcastChannel = new BroadcastChannel(SYNC_CHANNEL_NAME);
  } catch (err) {
    console.warn("BroadcastChannel not supported or failed to initialize:", err);
  }
}

/**
 * Dispatch a financial sync event to both the local window and other open tabs
 * @param {"cashflow-updated" | "payment-updated" | "transfer-updated" | "expense-updated"} eventType 
 * @param {object} [detail={}] 
 */
export const dispatchFinancialSync = (eventType = "cashflow-updated", detail = {}) => {
  if (typeof window === "undefined") return;

  // 1. Dispatch DOM CustomEvent in current window
  try {
    window.dispatchEvent(new CustomEvent(eventType, { detail }));
  } catch (err) {
    console.error("Error dispatching local CustomEvent:", err);
  }

  // 2. Broadcast across tabs/windows
  if (broadcastChannel) {
    try {
      broadcastChannel.postMessage({
        type: eventType,
        detail,
        timestamp: Date.now(),
      });
    } catch (err) {
      console.warn("Error posting BroadcastChannel message:", err);
    }
  }
};

/**
 * Subscribe to financial sync events across both the local window and other open tabs
 * @param {Function} callback (eventType: string, detail: object) => void
 * @returns {Function} Unsubscribe cleanup function
 */
export const subscribeFinancialSync = (callback) => {
  if (typeof window === "undefined") return () => {};

  const handleLocalCashflow = (e) => {
    callback("cashflow-updated", e.detail);
  };

  const handleLocalPayment = (e) => {
    callback("payment-updated", e.detail);
  };

  const handleBroadcastMessage = (e) => {
    if (e.data && e.data.type) {
      callback(e.data.type, e.data.detail);
    }
  };

  window.addEventListener("cashflow-updated", handleLocalCashflow);
  window.addEventListener("payment-updated", handleLocalPayment);

  if (broadcastChannel) {
    broadcastChannel.addEventListener("message", handleBroadcastMessage);
  }

  return () => {
    window.removeEventListener("cashflow-updated", handleLocalCashflow);
    window.removeEventListener("payment-updated", handleLocalPayment);
    if (broadcastChannel) {
      broadcastChannel.removeEventListener("message", handleBroadcastMessage);
    }
  };
};
