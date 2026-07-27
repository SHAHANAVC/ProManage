import express from "express";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { getCalendarEvents, addHoliday, deleteHoliday } from "../controllers/calendarController.js";

const router = express.Router();

// All staff can view calendar
router.get("/", protect, getCalendarEvents);

// Only admins and superadmins can add/delete holidays
router.post("/", protect, authorize("admin", "superAdmin"), addHoliday);
router.delete("/:id", protect, authorize("admin", "superAdmin"), deleteHoliday);

export default router;
