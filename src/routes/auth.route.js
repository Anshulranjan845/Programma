import { Router } from "express";
const router = Router();
import {
  sendOTP,
  verifyOTP,
  login,
  rotateRefreshToken,
  logout,
} from "../controllers/auth.controller.js";

router.post("/send-otp", sendOTP);
router.post("/verify-otp", verifyOTP);
router.post("/login", login);
router.get("/refresh", rotateRefreshToken);
router.get("/logout", logout);
// router.post("/google-auth", verifyGoogleIdToken);
export default router;
