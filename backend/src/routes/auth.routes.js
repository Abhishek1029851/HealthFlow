import { rateLimit } from "express-rate-limit";
import { Router } from "express";
import {
  currentUserController,
  loginController,
  logoutController,
  refreshController,
  registerDoctorController,
  registerPatientController,
} from "../controllers/auth.controller.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireSameOrigin } from "../middleware/require-same-origin.js";
import { validateBody } from "../middleware/validate-body.js";
import {
  loginSchema,
  registerDoctorSchema,
  registerPatientSchema,
} from "../validators/auth.schemas.js";

const authRouter = Router();
const credentialsRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({
      error: {
        code: "AUTH_RATE_LIMITED",
        message: "Too many authentication attempts. Please try again later.",
      },
    });
  },
});
const refreshRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_request, response) => {
    response.status(429).json({
      error: {
        code: "AUTH_RATE_LIMITED",
        message: "Too many session refreshes. Please try again later.",
      },
    });
  },
});

authRouter.post(
  "/register/patient",
  credentialsRateLimit,
  requireSameOrigin,
  validateBody(registerPatientSchema),
  registerPatientController,
);
authRouter.post(
  "/register/doctor",
  credentialsRateLimit,
  requireSameOrigin,
  validateBody(registerDoctorSchema),
  registerDoctorController,
);
authRouter.post(
  "/login",
  credentialsRateLimit,
  requireSameOrigin,
  validateBody(loginSchema),
  loginController,
);
authRouter.post("/refresh", refreshRateLimit, requireSameOrigin, refreshController);
authRouter.post("/logout", requireSameOrigin, logoutController);
authRouter.get("/me", authenticate, currentUserController);

export default authRouter;
