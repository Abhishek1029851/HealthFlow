import { AppError } from "../utils/app-error.js";

export function validateQuery(schema) {
  return (request, _response, next) => {
    const result = schema.safeParse(request.query);
    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join("."),
        message: issue.message,
      }));
      return next(
        new AppError(400, "VALIDATION_ERROR", "Query validation failed.", details),
      );
    }

    request.validatedQuery = result.data;
    return next();
  };
}
