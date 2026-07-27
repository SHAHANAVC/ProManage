import Holiday from "../models/Holiday.js";
import Staff from "../models/staff.js";
import Task from "../models/Task.js";

// Get all calendar events (Holidays + Birthdays)
export const getCalendarEvents = async (req, res) => {
  try {
    // 1. Fetch all holidays
    const holidays = await Holiday.find().populate("createdBy", "name email");

    // 2. Fetch all staff to get birthdays
    // Staff dob is stored as String or Date
    const staffs = await Staff.find({ dob: { $exists: true, $ne: null } }, "name dob role");

    // Format holidays for react-big-calendar
    const holidayEvents = holidays.map((h) => ({
      _id: h._id,
      title: h.title,
      start: h.date,
      end: h.date, // Single day event
      type: h.type, // 'holiday' or 'event'
      allDay: true,
      description: h.description,
      createdBy: h.createdBy,
    }));

    // Format birthdays
    const currentYear = new Date().getFullYear();
    const birthdayEvents = [];

    staffs.forEach((staff) => {
      if (staff.dob) {
        const dobDate = new Date(staff.dob);
        if (!isNaN(dobDate.getTime())) {
          // Add birthday for the current year
          const bdayThisYear = new Date(currentYear, dobDate.getMonth(), dobDate.getDate());
          birthdayEvents.push({
            _id: `bday-${staff._id}-${currentYear}`,
            title: `🎂 ${staff.name}'s Birthday`,
            start: bdayThisYear,
            end: bdayThisYear,
            type: "birthday",
            allDay: true,
            staffId: staff._id,
          });
          
          // Optionally add for next year too
          const bdayNextYear = new Date(currentYear + 1, dobDate.getMonth(), dobDate.getDate());
          birthdayEvents.push({
            _id: `bday-${staff._id}-${currentYear + 1}`,
            title: `🎂 ${staff.name}'s Birthday`,
            start: bdayNextYear,
            end: bdayNextYear,
            type: "birthday",
            allDay: true,
            staffId: staff._id,
          });
        }
      }
    });

    // 3. Fetch Tasks assigned to the user that have dueDates
    const tasks = await Task.find({ 
      assignedTo: req.user.id,
      dueDate: { $exists: true, $ne: null }
    });

    const taskEvents = tasks.map((t) => ({
      _id: t._id,
      title: `Task Deadline: ${t.title}`,
      start: t.dueDate,
      end: t.dueDate,
      type: "task",
      allDay: true,
      description: t.description || "Task Deadline",
    }));

    res.status(200).json([...holidayEvents, ...birthdayEvents, ...taskEvents]);
  } catch (error) {
    console.error("Error fetching calendar events:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Add a new Holiday/Event
export const addHoliday = async (req, res) => {
  try {
    console.log("Adding holiday. Body:", req.body);
    console.log("User:", req.user?._id, req.user?.role);
    const { title, date, description, type } = req.body;
    
    // Auth info should be in req.user (populated by authMiddleware)
    const staffId = req.user.id || req.user._id; 

    const newHoliday = new Holiday({
      title,
      date,
      description,
      type: type || "holiday",
      createdBy: staffId,
    });

    await newHoliday.save();
    res.status(201).json({ message: "Event added successfully", holiday: newHoliday });
  } catch (error) {
    console.error("Error adding holiday:", error);
    res.status(500).json({ message: "Server error" });
  }
};

// Delete a Holiday
export const deleteHoliday = async (req, res) => {
  try {
    const { id } = req.params;
    await Holiday.findByIdAndDelete(id);
    res.status(200).json({ message: "Event deleted successfully" });
  } catch (error) {
    console.error("Error deleting holiday:", error);
    res.status(500).json({ message: "Server error" });
  }
};
