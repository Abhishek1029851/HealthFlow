import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

export function requireSameOrigin(request, _response, next) {
  const origin = request.get("origin");
  if (origin && origin !== env.FRONTEND_ORIGIN) {
    return next(
      new AppError(403, "ORIGIN_NOT_ALLOWED", "This request origin is not allowed."),
    );
  }

  return next();
}
