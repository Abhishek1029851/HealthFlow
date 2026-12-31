import { Router } from "express";
import {
  createAdminSpecializationController,
  getAdminDashboardController,
  listAdminAppointmentsController,
  listAdminDoctorsController,
  listAdminPatientsController,
  listAdminSpecializationsController,
  reviewAdminDoctorController,
  setAdminDoctorAccountStatusController,
  setAdminPatientAccountStatusController,
  updateAdminSpecializationController,
} from "../controllers/admin.controller.js";
import { authenticate, requireRoles } from "../middleware/authenticate.js";
import { validateBody } from "../middleware/validate-body.js";
import { validateQuery } from "../middleware/validate-query.js";
import {
  accountStatusSchema,
  adminAppointmentQuerySchema,
  adminDoctorQuerySchema,
  adminPatientQuerySchema,
  createSpecializationSchema,
  reviewDoctorSchema,
  updateSpecializationSchema,
} from "../validators/admin.schemas.js";

const adminRouter = Router();

adminRouter.use(authenticate, requireRoles("admin"));
adminRouter.get("/dashboard", getAdminDashboardController);
adminRouter.get(
  "/doctors",
  validateQuery(adminDoctorQuerySchema),
  listAdminDoctorsController,
);
adminRouter.patch(
  "/doctors/:doctorId/review",
  validateBody(reviewDoctorSchema),
  reviewAdminDoctorController,
);
adminRouter.patch(
  "/doctors/:doctorId/account-status",
  validateBody(accountStatusSchema),
  setAdminDoctorAccountStatusController,
);
adminRouter.get(
  "/patients",
  validateQuery(adminPatientQuerySchema),
  listAdminPatientsController,
);
adminRouter.patch(
  "/patients/:patientId/account-status",
  validateBody(accountStatusSchema),
  setAdminPatientAccountStatusController,
);
adminRouter.get(
  "/appointments",
  validateQuery(adminAppointmentQuerySchema),
  listAdminAppointmentsController,
);
adminRouter.get("/specializations", listAdminSpecializationsController);
adminRouter.post(
  "/specializations",
  validateBody(createSpecializationSchema),
  createAdminSpecializationController,
);
adminRouter.patch(
  "/specializations/:specializationId",
  validateBody(updateSpecializationSchema),
  updateAdminSpecializationController,
);

export default adminRouter;
