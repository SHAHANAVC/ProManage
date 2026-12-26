import Task from "../models/Task.js";
import Staff from "../models/staff.js";
import Notification from "../models/Notification.js";
import { createNotificationInternal } from "./notificationController.js";

// ✅ Create Task
export const createTask = async (req, res) => {
  try {
    const { title, description, assignedTo, deadline, assignedBy, priority, department } = req.body;
    console.log(req.body);
    

    if (!title || !assignedTo) {
      return res.status(400).json({ message: "Title and assignedTo are required" });
    }

    const staff = await Staff.findById(assignedTo);
    if (!staff) return res.status(404).json({ message: "Staff not found" });

    // Store creator ID (prefer req.user._id from protect middleware)
    const creatorId = req.user?._id || assignedBy;

    const newTask = new Task({
      title,
      description,
      assignedTo,
      assignedBy: creatorId,
      dueDate: deadline,
      priority: priority || "normal",
      department: department || "Technical",
    });

    await newTask.save();

    // Trigger Notification for assigned staff
    await createNotificationInternal({
      recipient: assignedTo,
      title: "New Task Assigned 📋",
      message: `You have been assigned a new task: "${newTask.title || title}"`,
      type: 'task',
      link: 'tasks',
      taskId: newTask._id
    });

    res.status(201).json({
      message: "Task created successfully",
      task: newTask,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ Get Dashboard Tasks (Role-based)
export const getDashboardTasks = async (req, res) => {
  try {
    const { _id, role } = req.user;
    let query = {};

    if (role === "staff" || role === "administrative") {
      query = { assignedTo: _id };
    } else if (role === "teamlead") {
      query = { $or: [{ assignedTo: _id }, { assignedBy: _id }, { department: "Technical" }] };
    } else if (role === "admin") {
      query = { $or: [{ assignedTo: _id }, { assignedBy: _id }, { department: "Marketing" }] };
    }
    // For superAdmin, query remains empty to get all tasks

    const tasks = await Task.find(query)
      .populate("assignedBy", "name email")
      .populate("assignedTo", "name email")
      .populate("progressUpdates.updatedBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(tasks);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ Get all tasks (Role-based view: TL & Admin see their created tasks + team department tasks, SuperAdmin sees all)
export const getAllTasks = async (req, res) => {
  try {
    let query = {};
    const user = req.user;

    if (user) {
      if (user.role === "superAdmin") {
        // Super Admin sees all tasks created by everyone
        query = {};
      } else if (user.role === "teamlead") {
        // Team Lead sees tasks created by them, assigned to them, OR Technical team tasks
        query = { 
          $or: [
            { assignedBy: user._id }, 
            { assignedTo: user._id }, 
            { department: "Technical" }
          ] 
        };
      } else if (user.role === "admin") {
        // Admin sees tasks created by them, assigned to them, OR Marketing team tasks
        query = { 
          $or: [
            { assignedBy: user._id }, 
            { assignedTo: user._id }, 
            { department: "Marketing" }
          ] 
        };
      } else if (user.role === "staff" || user.role === "administrative") {
        // Staff sees tasks assigned to them
        query = { assignedTo: user._id };
      } else {
        query = { $or: [{ assignedBy: user._id }, { assignedTo: user._id }] };
      }
    } else if (req.query.assignedBy) {
      query = { assignedBy: req.query.assignedBy };
    }

    const tasks = await Task.find(query)
      .populate('assignedBy', 'name email role')
      .populate("assignedTo", "name email role")
      .populate("progressUpdates.updatedBy", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json(tasks);
  } catch (err) {
    console.log(err);
    
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ Get tasks for a specific staff
export const getTasksByStaff = async (req, res) => {
  try {
    console.log(req.params);
    
    const { staffId } = req.params;
    const tasks = await Task.find({ assignedTo: staffId })
      .populate('assignedBy', 'name email')
      .populate("progressUpdates.updatedBy", "name email")
      .sort({ createdAt: -1 });
    res.status(200).json(tasks);
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ Update task status or details (with audit log for deadline changes ONLY)
export const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    const task = await Task.findById(id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    // Track deadline (dueDate) changes ONLY for audit log
    const changes = {};
    if (updates.dueDate !== undefined) {
      let oldVal = task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : "";
      let newVal = updates.dueDate ? new Date(updates.dueDate).toISOString().split("T")[0] : "";

      if (oldVal !== newVal) {
        changes["dueDate"] = { from: oldVal, to: newVal };
      }
    }

    Object.assign(task, updates);

    if (Object.keys(changes).length > 0) {
      if (!task.editHistory) task.editHistory = [];
      task.editHistory.push({
        editedBy: req.user?._id,
        editedByName: req.user?.name || "User",
        editedByEmail: req.user?.email || "",
        timestamp: new Date(),
        changes,
      });
    }

    await task.save();

    res.status(200).json({ message: "Task updated successfully", task });
  } catch (err) {
    console.error("Error updating task:", err);
    res.status(500).json({ message: "Server error" });
  }
};
// ✅ Delete a task
export const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;
    const task = await Task.findByIdAndDelete(id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    try {
      const deletedLinked = await Notification.deleteMany({ taskId: task._id });
      if ((deletedLinked?.deletedCount ?? 0) === 0) {
        await Notification.deleteMany({
          type: "task",
          title: "New Task Assigned 📋",
          message: `You have been assigned a new task: "${task.title}"`,
          ...(task.assignedTo ? { recipient: task.assignedTo } : {}),
          $or: [{ taskId: null }, { taskId: { $exists: false } }]
        });
      }
    } catch (notifyErr) {
      console.error("Error deleting task notifications:", notifyErr);
    }

    res.status(200).json({ message: "Task deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Server error" });
  }
};
export const updateTaskProgress = async (req, res) => {
  try {
    const { id } = req.params; // task ID
    const { status, message } = req.body;
    const staffId = req.user?._id; // if using authentication
    const userRole = req.user?.role;
    const staffName = req.user?.name || "Staff";

    // Validate
    if (!message && !status) {
      return res.status(400).json({
        message: "Status or progress message is required",
      });
    }
    const task = await Task.findById(id);
    if (!task) return res.status(404).json({ message: "Task not found" });

    // Ensure staff is updating their own task, or privileged role
    const isAssigned = staffId && task.assignedTo.toString() === staffId.toString();
    const isPrivileged = ["superAdmin", "admin", "teamlead"].includes(userRole);
    if (!isAssigned && !isPrivileged) {
      return res.status(403).json({ message: "Not authorized to update this task" });
    }

    // Add daily message with author info
    if (message) {
      task.progressUpdates.push({
        message: message.trim(),
        status: status || task.status,
        date: new Date(),
        updatedBy: staffId,
        updatedByName: staffName,
      });
    }

    // Update status if provided
    if (status) {
      task.status = status;
    }

    await task.save();
    await task.populate("progressUpdates.updatedBy", "name email");

    res.status(200).json({
      message: "Task progress updated successfully",
      task,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// ✅ Edit a task progress update (within 24 hours by original author)
export const editTaskProgressUpdate = async (req, res) => {
  try {
    const { id, updateId } = req.params;
    const { message, status } = req.body;
    const userId = req.user?._id?.toString();
    const userRole = req.user?.role;

    if (!message || !message.trim()) {
      return res.status(400).json({
        message: "Update message cannot be empty",
      });
    }

    const task = await Task.findById(id);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    // Locate the specific progress update
    const updateIndex = task.progressUpdates.findIndex(
      (u) =>
        (u._id && u._id.toString() === updateId) ||
        (u.id && u.id.toString() === updateId) ||
        (u.date && new Date(u.date).getTime().toString() === updateId)
    );

    if (updateIndex === -1) {
      return res.status(404).json({ message: "Progress update not found" });
    }

    const update = task.progressUpdates[updateIndex];

    // Check author: must be the user who submitted the update
    // Fallback to task.assignedTo if legacy update without updatedBy
    const authorId = update.updatedBy
      ? update.updatedBy.toString()
      : task.assignedTo?.toString();
    const isAuthor = userId && authorId && userId === authorId;
    const isSuperAdmin = userRole === "superAdmin";

    if (!isAuthor && !isSuperAdmin) {
      return res.status(403).json({
        message: "You can only edit updates that you submitted",
      });
    }

    // Check 24-hour window
    const updateTime = new Date(update.date || task.createdAt).getTime();
    const now = Date.now();
    const diffInHours = (now - updateTime) / (1000 * 60 * 60);

    if (diffInHours > 24) {
      return res.status(403).json({
        message: "Updates can only be edited within 24 hours of submission",
      });
    }

    // Apply edits
    update.message = message.trim();

    if (status) {
      update.status = status;
      // If this is the latest update, sync task status
      if (updateIndex === task.progressUpdates.length - 1) {
        task.status = status;
      }
    }

    update.isEdited = true;
    update.editedAt = new Date();

    await task.save();
    await task.populate("progressUpdates.updatedBy", "name email");

    return res.status(200).json({
      message: "Update edited successfully",
      task,
      updatedUpdate: task.progressUpdates[updateIndex],
    });
  } catch (err) {
    console.error("Error editing progress update:", err);
    return res.status(500).json({ message: "Server error" });
  }
};