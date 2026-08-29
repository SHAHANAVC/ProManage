import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
    registerStudent,
    getRegistrations,
    getStudentById,
    updateStudentDetails,
    updateStatus,
    addPayment,
    getStudentsByCollege
} from "../controllers/ktuController.js";

const router = express.Router();

// Middleware to check if user is admin or superadmin
const requireAdminOrSuperAdmin = (req, res, next) => {
    if (req.user && (req.user.role === "admin" || req.user.role === "superAdmin" || req.user.role === "superadmin" || req.user.role === "administrative")) {
        next();
    } else {
        res.status(403).json({ message: "Access denied. Requires admin, superadmin, or administrative role." });
    }
};

// PUBLIC route
router.post("/register", registerStudent);

// PROTECTED routes
router.use(protect);
router.use(requireAdminOrSuperAdmin);

router.get("/by-college", getStudentsByCollege);
router.get("/registrations", getRegistrations);
router.get("/registrations/:id", getStudentById);
router.patch("/registrations/:id", updateStudentDetails);
router.patch("/registrations/:id/status", updateStatus);
router.post("/registrations/:id/payment", addPayment);

export default router;
