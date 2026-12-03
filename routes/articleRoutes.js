import express from "express";
import upload from "../middlewares/upload.js";
import {
  createArticle,
  getApprovedArticles,
  getArticleById,
  getMyArticles,
  getAllArticlesForAdmin,
  updateArticleStatus,
  deleteArticle,
} from "../controller/articleController.js";
import {middlewareToProtect, authorize } from "../middlewares/authMiddleware.js";

const router = express.Router();

// Public routes
router.get("/", getApprovedArticles);

// Signed-in user routes
router.post("/", middlewareToProtect, upload.single("image"), createArticle);
router.get("/my-articles", middlewareToProtect, getMyArticles);

// Admin routes
router.get(
  "/admin/all",
  middlewareToProtect,
  authorize("admin"),
  getAllArticlesForAdmin
);
router.patch(
  "/:id/status",
  middlewareToProtect,
  authorize("admin"),
  updateArticleStatus
);

// Single article & delete
router.get("/:id",middlewareToProtect, getArticleById);
router.delete("/:id", middlewareToProtect, deleteArticle);

export default router;