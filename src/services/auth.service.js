import { prisma } from "../config/prisma.js";
import jwt from "jsonwebtoken";
import { sendOtpEmail, verifyOtpEmail } from "../utils/email.js";
import { BadRequestError, ConflictError } from "../utils/error.js";
import bcrypt from "bcrypt";
import { generateAndStoreOtp, verifyUserOtp } from "../utils/otp.js";
import { logger } from "../config/logger.js";
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} from "../utils/auth.js";
import { redis } from "../config/redis.js";
import { config } from "../config/index.js";

export const sentOTP = async (firstname, lastname, email, password, role) => {
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw new ConflictError("User with this email already exists.");
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const meta = { firstname, lastname, email, hashedPassword, role };

  const { otp, otpSessionId } = await generateAndStoreOtp(meta);

  sendOtpEmail(email, otp);
  logger.info(
    `OTP email queued for : ${email} with session id :${otpSessionId}`,
  );

  return { otpSessionId };
};

export const verifyOtp = async (otp, sessionId) => {
  const meta = await verifyUserOtp(otp, sessionId);

  console.log(meta);
  if (meta === null) {
    throw new BadRequestError("Invalid or expired OTP", "OTP_INVALID");
  }
  const user = await prisma.user.create({
    data: {
      firstname: meta.firstname,
      lastname: meta.lastname,
      email: meta.email,
      role: meta.role,
      password: meta.hashedPassword,
      isEmailVerified: true,
    },
    select: {
      id: true,
      email: true,
      firstname: true,
      role: true,
    },
  });

  await verifyOtpEmail(meta);
  return user;
};

export const Login = async (email, password, deviceId) => {
  const existingUser = await prisma.user.findUnique({
    where: {
      email,
    },
  });
  if (!existingUser) {
    throw new BadRequestError("Email not found");
  }

  const isPasswordValid = bcrypt.compare(password, existingUser.password);

  if (!isPasswordValid) {
    throw new BadRequestError("Incorrect Password");
  }

  const accessToken = generateAccessToken(existingUser.id, existingUser.role);
  const refreshToken = generateRefreshToken(existingUser.id);

  const { jti } = jwt.decode(refreshToken);

  await redis.set(
    `refresh:${existingUser.id}:${deviceId}`,
    jti,
    "EX",
    config.REFRESH_TOKEN_EXP_SEC,
  );

  const { password: _password, ...safeUser } = existingUser;

  await redis.set(
    `user:${existingUser.id}`,
    JSON.stringify(safeUser),
    "EX",
    config.REDIS_USER_TTL,
  );
  return { accessToken, refreshToken, loggedInUser: safeUser };
};

export const RotateRefreshToken = async (refreshToken, deviceId) => {
  const payload = verifyRefreshToken(refreshToken);
  const { id: userId, jti } = payload;
  const storedJti = await redis.get(`refresh:${userId}:${deviceId}`);

  if (!storedJti) {
    throw new ForbiddenError("Session Expired", "Login AGAIN");
  }

  if (storedJti !== jti) {
    await redis.del(`refresh:${userId}:${deviceId}`);
    throw new ForbiddenError("Invalid Refresh Token", "Login AGAIN");
  }

  const newAccessToken = generateAccessToken(userId);
  const newRefreshToken = generateRefreshToken(userId);
  const { jti: newJti } = jwt.decode(newRefreshToken);
  await redis.set(
    `refresh:${userId}:${deviceId}`,
    newJti,
    "EX",
    config.REFRESH_TOKEN_EXP_SEC,
  );
  return { newAccessToken, newRefreshToken };
};

export const UserLogOut = async (refreshToken, deviceId) => {
  const payload = verifyRefreshToken(refreshToken);
  const { id: userId, jti } = payload;
  const storedJti = await redis.get(`refresh:${userId}:${deviceId}`);
  if (storedJti === jti) {
    await redis.del(`refresh:${userId}:${deviceId}`);
  }
};
export const verifyGoogleIdToken = async (idToken, deviceId) => {
  const ticket = await client.verifyIdToken({
    idToken,
    audience: config.GOOGLE_CLIENT_ID,
  });
  const payload = ticket.getPayload();

  if (!payload.sub || !payload.email) {
    throw new UnauthorizedError("Invalid Google Token Payload");
  }

  const googleUser = {
    provider: payload.iss,
    providerId: payload.sub,
    email: payload.email,
    firstName: payload.given_name,
    lastName: payload.family_name,
    emailVerified: payload.email_verified || false,
  };

  const user = await prisma.$transaction(async (tx) => {
    let googleAuth = await tx.authProvider.findUnique({
      where: {
        provider_providerId: {
          provider: googleUser.provider,
          providerId: googleUser.providerId,
        },
      },
      include: { user: true },
    });

    if (googleAuth) {
      return googleAuth.user;
    }

    let existingUser = await tx.user.findUnique({
      where: { email: googleUser.email },
    });

    if (existingUser) {
      await tx.authProvider.create({
        data: {
          provider: googleUser.provider,
          providerId: googleUser.providerId,
          userId: existingUser.id,
        },
      });
      return existingUser;
    }

    return await tx.user.create({
      data: {
        email: googleUser.email,
        firstName: googleUser.firstName,
        lastName: googleUser.lastName,
        emailVerified: googleUser.emailVerified,
        AuthProviders: {
          create: {
            provider: googleUser.provider,
            providerId: googleUser.providerId,
          },
        },
      },
    });
  });

  const accessToken = generateAccessToken(user.id);
  const refreshToken = generateRefreshToken(user.id);
  const { jti } = jwt.decode(refreshToken);
  await redis.set(
    `refresh:${user.id}:${deviceId}`,
    jti,
    "EX",
    config.REFRESH_TOKEN_EXP_SEC,
  );
  const { password: _password, ...safeUser } = user;
  await redis.set(
    `user:${user.id}`,
    JSON.stringify(safeUser),
    "EX",
    config.REDIS_USER_TTL,
  );
  return { accessToken, refreshToken, loggedInUser: safeUser };
};
