import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "../config/prisma.js";
import { redis } from "../config/redis.js";
import {
  NotFoundError,
  BadRequestError,
  UnauthorizedError,
} from "../utils/error.js";
import {
  sendPasswordResetEmail,
  sendPasswordChangedEmail,
} from "../utils/email.js";
import { logger } from "../config/logger.js";

// Redis key for reset token — stores userId against the hashed token
const RESET_TOKEN_TTL = 60 * 15; // 15 min (seconds)
const resetKey = (hashedToken) => `pwd-reset:${hashedToken}`;

// ─────────────────────────────────────────────
//  GET profile
// ─────────────────────────────────────────────
export const getProfileService = async (userId) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      firstname: true,
      lastname: true,
      email: true,
      avatarUrl: true,
      role: true,
      createdAt: true,
      updatedAt: true,
      _count: {
        select: {
          submission: true,
          problemSolved: true,
          playlists: true,
        },
      },
    },
  });

  if (!user) throw new NotFoundError("User not found.");
  return user;
};

// ─────────────────────────────────────────────
//  UPDATE profile  (name, image only)
// ─────────────────────────────────────────────
// services/user.service.js

export const updateProfileService = async (userId, updates) => {
  // Whitelist allowed fields
  const allowedFields = ["firstname", "lastname", "avatarUrl", "bio"];

  const filteredUpdates = {};

  for (const key of allowedFields) {
    if (updates[key] !== undefined) {
      filteredUpdates[key] = updates[key];
    }
  }

  if (Object.keys(filteredUpdates).length === 0) {
    throw new NotFoundError("No valid fields provided for update.");
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: filteredUpdates,
    select: {
      id: true,
      firstname: true,
      lastname: true,
      email: true,
      avatarUrl: true,
      bio: true,
      role: true,
    },
  });

  if (!user) {
    throw new NotFoundError("User not found.");
  }

  return user;
};

// ─────────────────────────────────────────────
//  DELETE profile
// ─────────────────────────────────────────────
export const deleteProfileService = async (userId) => {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("User not found.");

  await prisma.user.delete({ where: { id: userId } });
  logger.info("Account deleted", { userId });
};

// ─────────────────────────────────────────────
//  CHANGE password  (authenticated — knows old password)
// ─────────────────────────────────────────────
export const changePasswordService = async (
  userId,
  { currentPassword, newPassword },
) => {
  if (!currentPassword || !newPassword) {
    throw new BadRequestError("currentPassword and newPassword are required.");
  }
  if (newPassword.length < 8) {
    throw new BadRequestError("New password must be at least 8 characters.");
  }
  if (currentPassword === newPassword) {
    throw new BadRequestError(
      "New password must be different from the current password.",
    );
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("User not found.");

  const isMatch = await bcrypt.compare(currentPassword, user.password);
  if (!isMatch) throw new UnauthorizedError("Current password is incorrect.");

  const hashed = await bcrypt.hash(newPassword, 12);

  await prisma.user.update({
    where: { id: userId },
    data: { password: hashed },
  });

  // Non-blocking confirmation email
  sendPasswordChangedEmail({ to: user.email, name: user.firstname ?? "there" });

  logger.info("Password changed", { userId });
};

// ─────────────────────────────────────────────
//  FORGOT password
//  Flow:
//    1. Generate raw token  (sent in email link)
//    2. Hash it             (stored in Redis)
//    3. Redis key: pwd-reset:<hashedToken> = userId  TTL: 15min
// ─────────────────────────────────────────────
export const forgotPasswordService = async (email) => {
  if (!email) throw new BadRequestError("Email is required.");

  const user = await prisma.user.findUnique({ where: { email } });

  // Always return success — never reveal whether email exists
  if (!user) {
    logger.warn("Forgot password: email not found (silent)", { email });
    return;
  }

  // Generate secure random token
  const rawToken = crypto.randomBytes(32).toString("hex");
  const hashedToken = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");

  // Store hashed token → userId in Redis with TTL
  // No DB changes needed — schema stays clean
  await redis.set(resetKey(hashedToken), user.id, "EX", RESET_TOKEN_TTL);

  // Send raw token in email link — only the user ever sees it
  await sendPasswordResetEmail({
    to: user.email,
    name: user.firstname ?? "there",
    resetToken: rawToken,
  });

  logger.info("Password reset token stored in Redis", { userId: user.id });
};

// ─────────────────────────────────────────────
//  RESET password
//  Flow:
//    1. Hash the incoming raw token
//    2. Look up Redis key → get userId
//    3. Update password in DB
//    4. Delete Redis key (one-time use)
// ─────────────────────────────────────────────
export const resetPasswordService = async (rawToken, newPassword) => {
  if (!rawToken || !newPassword) {
    throw new BadRequestError("Token and new password are required.");
  }
  if (newPassword.length < 8) {
    throw new BadRequestError("Password must be at least 8 characters.");
  }

  // Hash the incoming token to look up in Redis
  const hashedToken = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");

  const userId = await redis.get(resetKey(hashedToken));

  // Redis returns null if key doesn't exist or has expired
  if (!userId) {
    throw new BadRequestError("Reset link is invalid or has expired.");
  }

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("User not found.");

  const hashed = await bcrypt.hash(newPassword, 12);

  await prisma.user.update({
    where: { id: userId },
    data: { password: hashed },
  });

  // Delete token immediately — one-time use only
  await redis.del(resetKey(hashedToken));
  // await redis.del(`user:${user.id}`);

  // Non-blocking confirmation email
  sendPasswordChangedEmail({ to: user.email, name: user.firstname ?? "there" });

  logger.info("Password reset successful", { userId });
};
