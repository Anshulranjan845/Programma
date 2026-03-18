import jwt from "jsonwebtoken";
import { config } from "../config/index.js";
import { UnauthorizedError, ForbiddenError } from "../utils/error.js";
import { asyncHandler } from "../utils/asynchandler.js";

export const authMiddleware = asyncHandler(async (req, res, next) => {
  let token;

  if (req.cookies?.accessToken) {
    token = req?.cookies?.accessToken;
  }

  if (!token && req.headers.authorization?.startsWith("Bearer")) {
    token = req.headers.authorization.split(" ")[1];
  }
  // console.log("Token found in request:", token);
  if (!token) {
    throw new UnauthorizedError("Not authorized, no token provided.");
  }

  try {
    const decoded = jwt.verify(token, config.JWT_ACCESS_SECRET);
    console.log("Decoded token:", decoded);

    req.user = {
      id: decoded.id,
      email: decoded.email,
      role: decoded.role,
    };

    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      throw new UnauthorizedError("Access token expired.");
    }

    throw new ForbiddenError("Invalid token.");
  }
});
