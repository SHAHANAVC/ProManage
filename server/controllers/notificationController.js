import Notification from "../models/Notification.js";
import Staff from "../models/staff.js";

// Helper to create notifications internally from backend controllers
export const createNotificationInternal = async ({ recipient, title, message, type = 'general', link = '' }) => {
  try {
    if (!recipient) return null;
    const notification = await Notification.create({
      recipient,
      title,
      message,
      type,
      link,
      isRead: false
    });
    return notification;
  } catch (error) {
    console.error("Error creating notification:", error);
    return null;
  }
};

// Helper to broadcast edit/audit notifications to all SuperAdmins
export const notifySuperAdmins = async ({ title, message, type = 'general', link = '' }) => {
  try {
    const superAdmins = await Staff.find({
      role: { $in: ['superAdmin', 'superadmin'] }
    }).select('_id email name');

    for (const sa of superAdmins) {
      await Notification.create({
        recipient: sa._id,
        title,
        message,
        type,
        link,
        isRead: false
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
            await Notification.create({
              recipient: userId,
              title: notifTitle,
              message: notifMessage,
              type: 'birthday',
              isRead: false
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
