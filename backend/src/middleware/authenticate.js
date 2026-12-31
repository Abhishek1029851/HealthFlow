import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import RefreshSession from "../models/RefreshSession.js";
import User from "../models/User.js";
import { ACCESS_COOKIE } from "../utils/auth-cookies.js";
import { AppError } from "../utils/app-error.js";

const JWT_ISSUER = "healthflow-api";
const JWT_AUDIENCE = "healthflow-client";

export async function authenticate(request, _response, next) {
  const token = request.cookies?.[ACCESS_COOKIE];
  if (!token) {
    return next(new AppError(401, "AUTHENTICATION_REQUIRED", "Please sign in."));
  }

  let claims;
  try {
    claims = jwt.verify(token, env.JWT_ACCESS_SECRET, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
  } catch (error) {
    if (["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"].includes(error.name)) {
      return next(new AppError(401, "INVALID_SESSION", "Please sign in again."));
    }
    return next(error);
  }

  if (
    typeof claims !== "object" ||
    claims.tokenType !== "access" ||
    typeof claims.sub !== "string" ||
    typeof claims.sid !== "string"
  ) {
    return next(new AppError(401, "INVALID_SESSION", "Please sign in again."));
  }

  try {
    const [user, activeSession] = await Promise.all([
      User.findOne({
        _id: claims.sub,
        accountStatus: "active",
      }).select("_id role"),
      RefreshSession.exists({
        userId: claims.sub,
        sessionId: claims.sid,
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      }),
    ]);

    if (!user || !activeSession) {
      return next(new AppError(401, "INVALID_SESSION", "Please sign in again."));
    }

    request.auth = {
      userId: user._id.toString(),
      role: user.role,
      sessionId: claims.sid,
    };
    return next();
  } catch (error) {
    return next(error);
  }
}

export function requireRoles(...roles) {
  return (request, _response, next) => {
    if (!request.auth || !roles.includes(request.auth.role)) {
      return next(new AppError(403, "FORBIDDEN", "You do not have access to this resource."));
    }
    return next();
  };
}
