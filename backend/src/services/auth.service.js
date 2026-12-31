import bcrypt from "bcrypt";
import { createHash, randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import RefreshSession from "../models/RefreshSession.js";
import User from "../models/User.js";
import Doctor from "../models/Doctor.js";
import { AppError } from "../utils/app-error.js";

const SALT_ROUNDS = 12;
const JWT_ISSUER = "healthflow-api";
const JWT_AUDIENCE = "healthflow-client";

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function unauthorized() {
  return new AppError(401, "INVALID_SESSION", "Please sign in again.");
}

function signAccessToken(user, sessionId) {
  return jwt.sign(
    { tokenType: "access", sid: sessionId },
    env.JWT_ACCESS_SECRET,
    {
      subject: user._id.toString(),
      expiresIn: env.JWT_ACCESS_TTL_SECONDS,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    },
  );
}

async function createSessionTokens(user) {
  const sessionId = randomUUID();
  const refreshToken = jwt.sign(
    { tokenType: "refresh" },
    env.JWT_REFRESH_SECRET,
    {
      subject: user._id.toString(),
      jwtid: sessionId,
      expiresIn: `${env.JWT_REFRESH_TTL_DAYS}d`,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    },
  );

  const now = new Date();
  const expiresAt = new Date(
    now.getTime() + env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
  );

  await RefreshSession.create({
    sessionId,
    userId: user._id,
    tokenHash: hashToken(refreshToken),
    expiresAt,
  });

  return {
    accessToken: signAccessToken(user, sessionId),
    refreshToken,
  };
}

function verifyRefreshToken(token) {
  let claims;
  try {
    claims = jwt.verify(token, env.JWT_REFRESH_SECRET, {
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
  } catch (error) {
    if (["JsonWebTokenError", "TokenExpiredError", "NotBeforeError"].includes(error.name)) {
      throw unauthorized();
    }
    throw error;
  }

  if (
    typeof claims !== "object" ||
    claims.tokenType !== "refresh" ||
    typeof claims.sub !== "string" ||
    typeof claims.jti !== "string"
  ) {
    throw unauthorized();
  }

  return claims;
}

async function createUser({ firstName, lastName, email, password, role }) {
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  return User.create({
    firstName,
    lastName,
    email,
    passwordHash,
    role,
  });
}

export async function registerPatient(input) {
  const user = await createUser({ ...input, role: "patient" });
  const tokens = await createSessionTokens(user);
  return { user, tokens };
}

export async function registerDoctor(input) {
  const user = await createUser({ ...input, role: "doctor" });
  const tokens = await createSessionTokens(user);
  return { user, tokens, profileSetupRequired: true };
}

export async function login({ email, password }) {
  const user = await User.findOne({ email, accountStatus: "active" })
    .select("+passwordHash");

  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new AppError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
  }

  const tokens = await createSessionTokens(user);
  return { user, tokens };
}

export async function refreshSession(token) {
  if (!token) throw unauthorized();
  const claims = verifyRefreshToken(token);
  const now = new Date();

  const session = await RefreshSession.findOneAndUpdate(
    {
      userId: claims.sub,
      sessionId: claims.jti,
      tokenHash: hashToken(token),
      revokedAt: null,
      expiresAt: { $gt: now },
    },
    { $set: { revokedAt: now } },
    { new: false },
  );

  if (!session) throw unauthorized();

  const user = await User.findOne({
    _id: claims.sub,
    accountStatus: "active",
  });
  if (!user) throw unauthorized();

  const tokens = await createSessionTokens(user);
  return { user, tokens };
}

export async function revokeRefreshSession(token) {
  if (!token) return;

  let claims;
  try {
    claims = verifyRefreshToken(token);
  } catch (error) {
    if (error instanceof AppError && error.statusCode === 401) return;
    throw error;
  }

  await RefreshSession.updateOne(
    {
      userId: claims.sub,
      sessionId: claims.jti,
      tokenHash: hashToken(token),
      revokedAt: null,
    },
    { $set: { revokedAt: new Date() } },
  );
}

export async function getCurrentUser(userId) {
  const user = await User.findOne({ _id: userId, accountStatus: "active" });
  if (!user) throw unauthorized();

  const doctorProfile =
    user.role === "doctor"
      ? await Doctor.findOne({ userId: user._id }).select("registrationStatus")
      : null;

  return { user, doctorProfile };
}
