import { Router } from "express";
import {
  getPatientDashboardController,
  getBookingAvailabilityController,
  createPatientAppointmentController,
  getPatientAppointmentController,
  getPatientAppointmentsController,
  getPatientProfileController,
  cancelPatientAppointmentController,
  reschedulePatientAppointmentController,
  updatePatientProfileController,
} from "../controllers/patient.controller.js";
import {
  getPatientConsultationController,
  listPatientConsultationsController,
} from "../controllers/consultation.controller.js";
import { authenticate, requireRoles } from "../middleware/authenticate.js";
import { validateQuery } from "../middleware/validate-query.js";
import { validateBody } from "../middleware/validate-body.js";
import {
  bookingAvailabilityQuerySchema,
  createAppointmentSchema,
  patientAppointmentQuerySchema,
  rescheduleAppointmentSchema,
} from "../validators/appointment.schemas.js";
import { updatePatientProfileSchema } from "../validators/patient.schemas.js";

const patientRouter = Router();

patientRouter.use(authenticate, requireRoles("patient"));
patientRouter.get(
  "/booking-availability",
  validateQuery(bookingAvailabilityQuerySchema),
  getBookingAvailabilityController,
);
patientRouter.get("/me/profile", getPatientProfileController);
patientRouter.patch(
  "/me/profile",
  validateBody(updatePatientProfileSchema),
  updatePatientProfileController,
);
patientRouter.get("/me/dashboard", getPatientDashboardController);
patientRouter.get("/me/consultations", listPatientConsultationsController);
patientRouter.get(
  "/me/consultations/:appointmentId",
  getPatientConsultationController,
);
patientRouter.get(
  "/me/appointments",
  validateQuery(patientAppointmentQuerySchema),
  getPatientAppointmentsController,
);
patientRouter.get(
  "/me/appointments/:appointmentId",
  getPatientAppointmentController,
);
patientRouter.post(
  "/appointments",
  validateBody(createAppointmentSchema),
  createPatientAppointmentController,
);
patientRouter.post(
  "/appointments/:appointmentId/cancel",
  cancelPatientAppointmentController,
);
patientRouter.patch(
  "/appointments/:appointmentId/reschedule",
  validateBody(rescheduleAppointmentSchema),
  reschedulePatientAppointmentController,
);

export default patientRouter;
