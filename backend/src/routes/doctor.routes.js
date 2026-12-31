import { Router } from "express";
import {
  getDoctorAppointmentsController,
  getDoctorAvailabilityController,
  getDoctorDashboardController,
  getDoctorPatientDetailsController,
  getDoctorProfileController,
  getPublicDoctorProfileController,
  acceptDoctorAppointmentController,
  rejectDoctorAppointmentController,
  searchDoctorsController,
  saveDoctorAvailabilityController,
  updateDoctorProfileController,
} from "../controllers/doctor.controller.js";
import {
  completeDoctorConsultationController,
  createDoctorPrescriptionController,
  getDoctorConsultationController,
  listDoctorConsultationsController,
  listDoctorPrescriptionsController,
  startDoctorConsultationController,
  updateDoctorClinicalNotesController,
} from "../controllers/consultation.controller.js";
import { authenticate, requireRoles } from "../middleware/authenticate.js";
import { validateQuery } from "../middleware/validate-query.js";
import { validateBody } from "../middleware/validate-body.js";
import {
  updateDoctorProfileSchema,
  weeklyAvailabilitySchema,
} from "../validators/doctor.schemas.js";
import {
  clinicalNotesSchema,
  createPrescriptionSchema,
} from "../validators/consultation.schemas.js";
import { searchDoctorsSchema } from "../validators/doctor-discovery.schemas.js";

const doctorRouter = Router();

doctorRouter.use("/me", authenticate, requireRoles("doctor"));
doctorRouter.get("/me/profile", getDoctorProfileController);
doctorRouter.put(
  "/me/profile",
  validateBody(updateDoctorProfileSchema),
  updateDoctorProfileController,
);
doctorRouter.get("/me/availability", getDoctorAvailabilityController);
doctorRouter.put(
  "/me/availability",
  validateBody(weeklyAvailabilitySchema),
  saveDoctorAvailabilityController,
);
doctorRouter.get("/me/dashboard", getDoctorDashboardController);
doctorRouter.get("/me/appointments", getDoctorAppointmentsController);
doctorRouter.get("/me/consultations", listDoctorConsultationsController);
doctorRouter.get(
  "/me/consultations/:appointmentId",
  getDoctorConsultationController,
);
doctorRouter.get("/me/prescriptions", listDoctorPrescriptionsController);
doctorRouter.post(
  "/me/appointments/:appointmentId/consultation/start",
  startDoctorConsultationController,
);
doctorRouter.patch(
  "/me/consultations/:appointmentId/notes",
  validateBody(clinicalNotesSchema),
  updateDoctorClinicalNotesController,
);
doctorRouter.post(
  "/me/consultations/:appointmentId/prescriptions",
  validateBody(createPrescriptionSchema),
  createDoctorPrescriptionController,
);
doctorRouter.post(
  "/me/consultations/:appointmentId/complete",
  completeDoctorConsultationController,
);
doctorRouter.post(
  "/me/appointments/:appointmentId/accept",
  acceptDoctorAppointmentController,
);
doctorRouter.post(
  "/me/appointments/:appointmentId/reject",
  rejectDoctorAppointmentController,
);
doctorRouter.get(
  "/me/appointments/:appointmentId/patient",
  getDoctorPatientDetailsController,
);
doctorRouter.get("/", validateQuery(searchDoctorsSchema), searchDoctorsController);
doctorRouter.get("/:doctorId", getPublicDoctorProfileController);

export default doctorRouter;
