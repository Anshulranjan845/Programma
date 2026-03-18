import { asyncHandler } from "../utils/asynchandler.js";
import { BadRequestError } from "../utils/error.js";
import {
  getProfileService,
  updateProfileService,
  deleteProfileService,
  changePasswordService,
  forgotPasswordService,
  resetPasswordService,
} from "../services/user.service.js";

// ─────────────────────────────────────────────
//  GET /profile
// ─────────────────────────────────────────────
export const getProfile = asyncHandler(async (req, res) => {
  const user = await getProfileService(req.user.id);

  res.status(200).json({
    success: true,
    message: "Profile fetched successfully.",
    user,
  });
});

// ─────────────────────────────────────────────
//  PUT /profile
//  Body: { name?, image? }
// ─────────────────────────────────────────────
// controllers/user.controller.js

export const updateProfile = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const { email, password, role, ...allowedUpdates } = req.body;

  if (email || password || role) {
    throw new BadRequestError(
      "Email, password, and role cannot be updated from this endpoint.",
    );
  }

  const updatedUser = await updateProfileService(userId, allowedUpdates);

  res.status(200).json({
    success: true,
    message: "Profile updated successfully.",
    data: updatedUser,
  });
});

// ─────────────────────────────────────────────
//  DELETE /profile
// ─────────────────────────────────────────────
export const deleteProfile = asyncHandler(async (req, res) => {
  await deleteProfileService(req.user.id);

  res.status(200).json({
    success: true,
    message: "Account deleted successfully.",
  });
});

// ─────────────────────────────────────────────
//  PUT /change-password
//  Body: { currentPassword, newPassword }
//  Requires: authenticated user
// ─────────────────────────────────────────────
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  await changePasswordService(req.user.id, { currentPassword, newPassword });

  res.status(200).json({
    success: true,
    message:
      "Password changed successfully. A confirmation email has been sent.",
  });
});

// ─────────────────────────────────────────────
//  POST /forgot-password
//  Body: { email }
//  Public route — no auth required
// ─────────────────────────────────────────────
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  await forgotPasswordService(email);

  // Always return success — never reveal if email exists
  res.status(200).json({
    success: true,
    message: "If an account exists for that email, a reset link has been sent.",
  });
});

// ─────────────────────────────────────────────
//  POST /reset-password
//  Body: { token, newPassword }
//  Public route — no auth required
// ─────────────────────────────────────────────
export const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;

  await resetPasswordService(token, newPassword);

  res.status(200).json({
    success: true,
    message:
      "Password reset successfully. You can now log in with your new password.",
  });
});
