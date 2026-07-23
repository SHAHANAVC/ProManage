import express from "express";
import { createClient, getClients, updateClient, deleteClient } from "../controllers/clientController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";

const router = express.Router();

// Routes
// Note: We use the existing protect middleware. Admin/SuperAdmin can create and delete.
// Staff/Administrative can view and update (restricted by logic in the controller).

router.route("/")
  .post(protect, authorize("admin", "superAdmin"), createClient)
  .get(protect, getClients);

router.route("/:id")
  .put(protect, updateClient)
  .delete(protect, authorize("admin", "superAdmin"), deleteClient);

export default router;
