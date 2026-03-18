import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import {
  getProfile,
  updateProfile,
  deleteProfile,
  changePassword,
  forgotPassword,
  resetPassword,
} from "../controllers/user.controller.js";

const userRouter = Router();

userRouter.get("/profile", authMiddleware, getProfile);
userRouter.put("/profile", authMiddleware, updateProfile);
userRouter.delete("/profile", authMiddleware, deleteProfile);
userRouter.put("/change-password", authMiddleware, changePassword);

// ── Public routes (no auth) ───────────────────
userRouter.post("/forgot-password", forgotPassword);
userRouter.post("/reset-password", resetPassword);

export default userRouter;
