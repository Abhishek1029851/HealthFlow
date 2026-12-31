import { env } from "../config/env.js";

export const ACCESS_COOKIE = "healthflow_access";
export const REFRESH_COOKIE = "healthflow_refresh";

const baseCookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax",
};

export function setAuthCookies(response, { accessToken, refreshToken }) {
  response.cookie(ACCESS_COOKIE, accessToken, {
    ...baseCookieOptions,
    path: "/api",
    maxAge: env.JWT_ACCESS_TTL_SECONDS * 1000,
  });
  response.cookie(REFRESH_COOKIE, refreshToken, {
    ...baseCookieOptions,
    path: "/api/auth",
    maxAge: env.JWT_REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookies(response) {
  response.clearCookie(ACCESS_COOKIE, {
    ...baseCookieOptions,
    path: "/api",
  });
  response.clearCookie(REFRESH_COOKIE, {
    ...baseCookieOptions,
    path: "/api/auth",
  });
}
