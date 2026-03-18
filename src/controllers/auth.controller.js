import { config } from "../config/index.js";
import {
  Login,
  RotateRefreshToken,
  sentOTP,
  UserLogOut,
  verifyOtp,
} from "../services/auth.service.js";
import { asyncHandler } from "../utils/asynchandler.js";
import { verifyRefreshToken } from "../utils/auth.js";
import getDeviceFingerprint from "../utils/deviceFingerprint.js";
import { BadRequestError, UnauthorizedError } from "../utils/error.js";

export const sendOTP = asyncHandler(async (req, res) => {
  const { firstname, lastname, email, password, confirmpassword, role } =
    req.body;

  if (
    !firstname ||
    !lastname ||
    !email ||
    !password ||
    !confirmpassword ||
    !role
  ) {
    throw new BadRequestError("All field are mandatory");
  }

  if (password !== confirmpassword) {
    throw new BadRequestError("Passwords do not match");
  }

  const { otpSessionId } = await sentOTP(
    firstname,
    lastname,
    email,
    password,
    role,
  );

  console.log(otpSessionId);

  res
    .cookie("otp_session", otpSessionId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: config.OTP_TTL * 1000,
    })
    .status(200)
    .json({
      success: true,
      message: "OTP sent successfully",
    });
});

export const verifyOTP = asyncHandler(async (req, res) => {
  const { otp } = req.body;
  const otpSessionId = req.cookies.otp_session;
  if (!otp || !otpSessionId) {
    throw new BadRequestError("otp is expired or wrong");
  }

  const user = await verifyOtp(otp, otpSessionId);

  res.clearCookie("otp_session");

  res.status(201).json({
    success: true,
    message: "User created successfully",
    data: user,
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new BadRequestError("Invalid credentials");
  }
  const deviceId = getDeviceFingerprint(req);
  const { accessToken, refreshToken, loggedInUser } = await Login(
    email,
    password,
    deviceId,
  );

  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: config.ACCESS_TOKEN_EXP_SEC * 1000,
  });

  res
    .cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      maxAge: config.REFRESH_TOKEN_EXP_SEC * 1000,
    })
    .status(200)
    .json({
      success: true,
      message: "User Logged in successfully",
      data: {
        user: loggedInUser,
      },
    });
});

export const rotateRefreshToken = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies.refreshToken;

  if (!refreshToken) {
    throw new UnauthorizedError("Refresh token missing", "LOGIN AGAIN");
  }

  const deviceId = getDeviceFingerprint(req);

  const { newRefreshToken, newAccessToken } = RotateRefreshToken(
    refreshToken,
    deviceId,
  );

  res.cookie("accessToken", newAccessToken, {
    httpOnly: true,
    sameSite: true,
    secure: process.env.NODE_ENV === "production",
    maxAge: config.ACCESS_TOKEN_EXP_SEC * 1000,
  });
  res
    .cookie("refreshToken", newRefreshToken, {
      httpOnly: true,
      sameSite: true,
      secure: process.env.NODE_ENV === "production",
      maxAge: config.REFRESH_TOKEN_EXP_SEC * 1000,
    })
    .status(200)
    .json({
      success: true,
      message: "Access and Refresh token reissued",
    });
});

export const logout = asyncHandler(async (req, res) => {
  const refreshToken = req.cookies.refreshToken;
  if (!refreshToken) {
    throw new UnauthorizedError("Refresh token missing", "LOGIN AGAIN");
  }
  const deviceId = getDeviceFingerprint(req);
  UserLogOut(refreshToken, deviceId);

  res.clearCookie("accessToken");
  res.clearCookie("refreshToken");
  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
});

export const constverifyGoogleIdToken = asyncHandler(async (req, res) => {
  const { idToken } = req.body;
  if (!idToken) {
    throw new BadRequestError("Invalid Google ID Token", "INVALID TOKEN");
  }

  const deviceId = getDeviceFingerprint(req);

  const { accessToken, refreshToken, loggedInUser } = await verifyGoogleIdToken(
    idToken,
    deviceId,
  );

  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: true,
    sameSite: "strict",
    maxAge: config.ACCESS_TOKEN_EXP_SEC * 1000,
  });
  res
    .cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      maxAge: config.REFRESH_TOKEN_EXP_SEC * 1000,
    })
    .status(200)
    .json({
      success: true,
      message: "Logged in successfully",
      loggedInUser,
    });
});
