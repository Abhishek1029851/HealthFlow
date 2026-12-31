import { AppError } from "../utils/app-error.js";

export function notFoundHandler(_request, _response, next) {
  next(new AppError(404, "NOT_FOUND", "The requested endpoint does not exist."));
}
