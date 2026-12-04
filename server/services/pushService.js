import * as webpush from "web-push";
import mongoose from "mongoose";
import PushSubscription from "../models/PushSubscription.js";

let configuredSignature = "";
let webPushClient = webpush;
let bypassDbCheckForTests = false;

export const __setPushTestHooks = ({ client = webpush, bypassDbCheck = false } = {}) => {
  webPushClient = client || webpush;
  bypassDbCheckForTests = Boolean(bypassDbCheck);
};

export const getVapidPublicKey = () => {
  return (process.env.VAPID_PUBLIC_KEY || "").trim();
};

export const configureWebPush = () => {
  const publicKey = getVapidPublicKey();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || "").trim();
  const subject = (process.env.VAPID_SUBJECT || "mailto:admin@promanage.app").trim();

  if (!publicKey || !privateKey) {
    return { configured: false, publicKey: "", subject };
  }

  const nextSignature = `${subject}|${publicKey}|${privateKey}`;
  if (configuredSignature !== nextSignature) {
    try {
      webPushClient.setVapidDetails(subject, publicKey, privateKey);
      configuredSignature = nextSignature;
    } catch (error) {
      console.error("Invalid VAPID configuration for web-push:", error.message);
      return { configured: false, publicKey: "", subject };
    }
  }

  return { configured: true, publicKey, subject };
};

export const isPushConfigured = () => {
  return configureWebPush().configured;
};

export const buildPushPayload = ({ notificationId, title, message, type = "general", link = "" }) => {
  const idStr = notificationId ? String(notificationId) : undefined;
  return JSON.stringify({
    notificationId: idStr,
    title: title || "ProManage Notification",
    body: message || "",
    type,
    link: link || "",
    tag: idStr ? `promanage-${idStr}` : `promanage-${type}`,
    icon: "/images/icon.png",
    badge: "/images/icon.png",
    data: {
      url: "/",
      link: link || "",
      type,
      notificationId: idStr,
    },
  });
};

export const upsertPushSubscription = async ({ userId, role, subscription, userAgent = "" }) => {
  if (!userId || !subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
    throw new Error("Invalid push subscription payload");
  }

  const endpoint = String(subscription.endpoint).trim();

  return PushSubscription.findOneAndUpdate(
    { endpoint },
    {
      $set: {
        user: userId,
        role: role || "staff",
        endpoint,
        expirationTime: subscription.expirationTime ?? null,
        keys: {
          p256dh: String(subscription.keys.p256dh),
          auth: String(subscription.keys.auth),
        },
        userAgent: String(userAgent || "").slice(0, 500),
        lastUsedAt: new Date(),
      },
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
};

export const removePushSubscription = async ({ userId, endpoint }) => {
  if (!userId || !endpoint) {
    return { deletedCount: 0 };
  }
  return PushSubscription.deleteMany({
    user: userId,
    endpoint: String(endpoint).trim(),
  });
};

export const sendPushNotificationToUser = async (recipientId, payloadData) => {
  try {
    if (!recipientId) {
      return { sent: 0, removed: 0, skipped: true };
    }

    const { configured } = configureWebPush();
    if (!configured) {
      return { sent: 0, removed: 0, skipped: true };
    }

    if (!bypassDbCheckForTests && mongoose.connection.readyState !== 1) {
      return { sent: 0, removed: 0, skipped: true };
    }

    const subscriptions = await PushSubscription.find({ user: recipientId });
    if (!subscriptions || subscriptions.length === 0) {
      return { sent: 0, removed: 0 };
    }

    // Deduplicate by endpoint so a single device never receives duplicate pushes
    const uniqueSubs = [];
    const seenEndpoints = new Set();
    for (const sub of subscriptions) {
      if (sub?.endpoint && !seenEndpoints.has(sub.endpoint)) {
        seenEndpoints.add(sub.endpoint);
        uniqueSubs.push(sub);
      }
    }

    const payload = buildPushPayload(payloadData);
    const invalidSubscriptionIds = [];
    let sentCount = 0;

    await Promise.all(
      uniqueSubs.map(async (sub) => {
        const pushTarget = {
          endpoint: sub.endpoint,
          expirationTime: sub.expirationTime ?? null,
          keys: {
            p256dh: sub.keys?.p256dh,
            auth: sub.keys?.auth,
          },
        };

        try {
          await webPushClient.sendNotification(pushTarget, payload);
          sentCount += 1;
        } catch (err) {
          const statusCode = err?.statusCode;
          if (statusCode === 404 || statusCode === 410) {
            if (sub._id) {
              invalidSubscriptionIds.push(sub._id);
            }
          } else {
            console.error(
              `Web Push delivery failed for endpoint (${statusCode || "unknown"}):`,
              err?.message || err
            );
          }
        }
      })
    );

    let removedCount = 0;
    if (invalidSubscriptionIds.length > 0) {
      const deleteResult = await PushSubscription.deleteMany({
        _id: { $in: invalidSubscriptionIds },
      });
      removedCount = deleteResult?.deletedCount ?? invalidSubscriptionIds.length;
    }

    return { sent: sentCount, removed: removedCount };
  } catch (error) {
    console.error("Error sending web push notifications:", error?.message || error);
    return { sent: 0, removed: 0, error: error?.message };
  }
};
