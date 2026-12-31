import { AppError } from "../utils/app-error.js";

export function errorHandler(error, _request, response, next) {
  if (response.headersSent) {
    next(error);
    return;
  }

  if (
    error instanceof SyntaxError &&
    error.status === 400 &&
    Object.prototype.hasOwnProperty.call(error, "body")
  ) {
    response.status(400).json({
      error: {
        code: "INVALID_JSON",
        message: "Request body contains invalid JSON.",
      },
    });
    return;
  }

  if (error instanceof AppError) {
    const responseError = {
      code: error.code,
      message: error.message,
    };
    if (error.details) responseError.details = error.details;

    response.status(error.statusCode).json({
      error: responseError,
    });
    return;
  }

  if (error?.name === "ValidationError") {
    response.status(400).json({
      error: {
        code: "MODEL_VALIDATION_ERROR",
        message: "The submitted data is invalid.",
        details: Object.keys(error.errors || {}).map((field) => ({
          field,
          message: "Invalid value.",
        })),
      },
    });
    return;
  }

  if (error?.name === "CastError") {
    response.status(400).json({
      error: {
        code: "INVALID_VALUE",
        message: "A request value has an invalid format.",
      },
    });
    return;
  }

  if (error?.name === "VersionError") {
    response.status(409).json({
      error: {
        code: "CONCURRENT_UPDATE",
        message: "This record changed elsewhere. Reload it and try again.",
      },
    });
    return;
  }

  if (error?.code === 11000) {
    response.status(409).json({
      error: {
        code: "DUPLICATE_RESOURCE",
        message: "A record with the provided unique value already exists.",
      },
    });
    return;
  }

  console.error("Unhandled API error:", error);
  response.status(500).json({
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected error occurred.",
    },
  });
}
