import { AppError } from "../utils/app-error.js";

export function validateBody(schema) {
  return (request, _response, next) => {
    const result = schema.safeParse(request.body);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return next(
        new AppError(400, "VALIDATION_ERROR", "Request validation failed.", details),
      );
    }

    request.validatedBody = result.data;
    return next();
  };
}
