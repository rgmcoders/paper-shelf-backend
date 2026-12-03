import express from "express";
import {
  getMyNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../controller/notificationController.js";
import { middlewareToProtect  } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/", middlewareToProtect, getMyNotifications);
router.patch("/read-all", middlewareToProtect, markAllNotificationsAsRead);
router.patch("/:id/read", middlewareToProtect, markNotificationAsRead);

export default router;