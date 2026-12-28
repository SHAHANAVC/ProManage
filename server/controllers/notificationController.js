import Notification from "../models/Notification.js";
import Staff from "../models/staff.js";
import {
  getVapidPublicKey,
  isPushConfigured,
  removePushSubscription,
  sendPushNotificationToUser,
  upsertPushSubscription,
} from "../services/pushService.js";

// Helper to create notifications internally from backend controllers
export const createNotificationInternal = async ({ recipient, title, message, type = 'general', link = '', taskId = null }) => {
  try {
    if (!recipient) return null;
    const notification = await Notification.create({
      recipient,
      title,
      message,
      type,
      link,
      isRead: false,
      ...(taskId ? { taskId } : {})
    });

    // Deliver background Web Push notification (non-blocking for notification creation)
    await sendPushNotificationToUser(recipient, {
      notificationId: notification?._id,
      title,
      message,
      type,
      link
    });

    return notification;
  } catch (error) {
    console.error("Error creating notification:", error);
    return null;
  }
};

// Helper to broadcast edit/audit notifications to all SuperAdmins
export const notifySuperAdmins = async ({ title, message, type = 'general', link = '',  excludeUser =null }) => {
  try {
    // Find all SuperAdmins except the action performer
    const filter = {
      role: { $in: ['superAdmin', 'superadmin'] }
    };

    if (excludeUser) {
      filter._id = { $ne: excludeUser };
    }

    const superAdmins = await Staff.find(filter).select('_id email name');
    const seenRecipients = new Set();

    for (const sa of superAdmins) {
      const recipientId = sa?._id ? String(sa._id) : null;
      if (!recipientId || seenRecipients.has(recipientId)) continue;
      seenRecipients.add(recipientId);

      await createNotificationInternal({
        recipient: sa._id,
        title,
        message,
        type,
        link,
      });
    }
  } catch (error) {
    console.error("Error notifying super admins:", error);
  }
};

// @desc    Get user notifications
// @route   GET /api/notifications
// @access  Private
export const getNotifications = async (req, res) => {
  try {
    const userId = req.user._id;
    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0, 0);

    // 🎂 Birthday Broadcast Check across all staff members
    try {
      const allStaff = await Staff.find({ dob: { $exists: true, $ne: null } }, '_id name dob');
      
      for (const person of allStaff) {
        let isBirthdayToday = false;

        if (typeof person.dob === 'string' && person.dob.includes('-')) {
          const parts = person.dob.split('T')[0].split('-');
          if (parts.length === 3) {
            const dobMonth = parseInt(parts[1], 10) - 1;
            const dobDate = parseInt(parts[2], 10);
            if (dobMonth === today.getMonth() && dobDate === today.getDate()) {
              isBirthdayToday = true;
            }
          }
        }

        if (!isBirthdayToday) {
          const dob = new Date(person.dob);
          if (!isNaN(dob.getTime())) {
            if (
              (dob.getMonth() === today.getMonth() && dob.getDate() === today.getDate()) ||
              (dob.getUTCMonth() === today.getMonth() && dob.getUTCDate() === today.getDate())
            ) {
              isBirthdayToday = true;
            }
          }
        }

        if (isBirthdayToday) {
          const isSelf = person._id.toString() === userId.toString();
          const cleanName = person.name 
            ? person.name.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
            : 'Someone';

          const notifTitle = isSelf 
            ? "Happy Birthday! 🎂" 
            : `Today is ${cleanName}'s birthday! 🎉🎂`;
            
          const notifMessage = isSelf
            ? `Wishing you a fantastic day filled with joy, laughter and great memories from all of us!`
            : `Today is ${cleanName}'s birthday! Wish them a great day 🎉`;

          // Check if notification already exists for this recipient & target birthday person today
          const existingBdayNotif = await Notification.findOne({
            recipient: userId,
            type: 'birthday',
            title: notifTitle,
            createdAt: { $gte: todayStart }
          });

          if (!existingBdayNotif) {
            await createNotificationInternal({
              recipient: userId,
              title: notifTitle,
              message: notifMessage,
              type: 'birthday',
              link: ''
            });
          }
        }
      }
    } catch (bdayErr) {
      console.error("Error checking broadcast birthdays:", bdayErr);
    }

    const notifications = await Notification.find({ recipient: userId })
      .sort({ createdAt: -1 })
      .limit(30);

    const unreadCount = await Notification.countDocuments({
      recipient: userId,
      isRead: false
    });

    res.json({ notifications, unreadCount });
  } catch (error) {
    res.status(500).json({ message: "Error fetching notifications", error: error.message });
  }
};

// @desc    Mark all notifications as read
// @route   PUT /api/notifications/read-all
// @access  Private
export const markAllAsRead = async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { isRead: true }
    );
    res.json({ message: "All notifications marked as read" });
  } catch (error) {
    res.status(500).json({ message: "Error updating notifications", error: error.message });
  }
};

// @desc    Mark single notification as read
// @route   PUT /api/notifications/:id/read
// @access  Private
export const markAsRead = async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user._id },
      { isRead: true },
      { new: true }
    );
    if (!notification) return res.status(404).json({ message: "Notification not found" });
    res.json(notification);
  } catch (error) {
    res.status(500).json({ message: "Error updating notification", error: error.message });
  }
};

// @desc    Clear all notifications
// @route   DELETE /api/notifications/clear
// @access  Private
export const clearNotifications = async (req, res) => {
  try {
    await Notification.deleteMany({ recipient: req.user._id });
    res.json({ message: "Notifications cleared" });
  } catch (error) {
    res.status(500).json({ message: "Error clearing notifications", error: error.message });
  }
};

// @desc    Get VAPID public key for Web Push subscription
// @route   GET /api/notifications/push/public-key
// @access  Private
export const getVapidPublicKeyHandler = async (req, res) => {
  try {
    const publicKey = getVapidPublicKey();
    const configured = isPushConfigured();

    if (!configured || !publicKey) {
      return res.status(503).json({
        success: false,
        configured: false,
        message: "Web Push notifications are not configured on the server"
      });
    }

    res.json({
      success: true,
      configured: true,
      publicKey
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Error retrieving VAPID public key",
      error: error.message
    });
  }
};

// @desc    Save or update a user's browser push subscription
// @route   POST /api/notifications/push/subscribe
// @access  Private
export const subscribeToPush = async (req, res) => {
  try {
    const subscription = req.body?.subscription || req.body;

    if (
      !subscription ||
      typeof subscription.endpoint !== "string" ||
      !subscription.endpoint.trim() ||
      !subscription.keys?.p256dh ||
      !subscription.keys?.auth
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid push subscription (endpoint and keys.p256dh / keys.auth) is required"
      });
    }

    const saved = await upsertPushSubscription({
      userId: req.user._id,
      role: req.user.role,
      subscription,
      userAgent: req.headers["user-agent"] || ""
    });

    res.status(201).json({
      success: true,
      message: "Push subscription saved",
      subscriptionId: saved._id
    });
  } catch (error) {
    console.error("Error saving push subscription:", error);
    res.status(500).json({
      success: false,
      message: "Error saving push subscription",
      error: error.message
    });
  }
};

// @desc    Remove a user's browser push subscription
// @route   DELETE /api/notifications/push/unsubscribe
// @access  Private
export const unsubscribeFromPush = async (req, res) => {
  try {
    const endpoint = req.body?.endpoint || req.query?.endpoint;

    if (!endpoint || typeof endpoint !== "string" || !endpoint.trim()) {
      return res.status(400).json({
        success: false,
        message: "Subscription endpoint is required"
      });
    }

    const result = await removePushSubscription({
      userId: req.user._id,
      endpoint
    });

    res.json({
      success: true,
      message: "Push subscription removed",
      deletedCount: result?.deletedCount || 0
    });
  } catch (error) {
    console.error("Error removing push subscription:", error);
    res.status(500).json({
      success: false,
      message: "Error removing push subscription",
      error: error.message
    });
  }
};
