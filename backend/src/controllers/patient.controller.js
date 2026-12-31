import {
  getPatientDashboard,
  getPatientProfile,
  updatePatientProfile,
} from "../services/patient.service.js";
import {
  cancelPatientAppointment,
  createPatientAppointment,
  getBookingAvailability,
  getPatientAppointment,
  getPatientAppointments,
  reschedulePatientAppointment,
} from "../services/appointment.service.js";

export async function getPatientProfileController(request, response) {
  const profile = await getPatientProfile(request.auth.userId);
  response.json({ profile });
}

export async function updatePatientProfileController(request, response) {
  const profile = await updatePatientProfile(
    request.auth.userId,
    request.validatedBody,
  );
  response.json({ profile });
}

export async function getPatientDashboardController(request, response) {
  const dashboard = await getPatientDashboard(request.auth.userId);
  response.json({ dashboard });
}

export async function getBookingAvailabilityController(request, response) {
  const availability = await getBookingAvailability(
    request.auth.userId,
    request.validatedQuery,
  );
  response.json({ availability });
}

export async function createPatientAppointmentController(request, response) {
  const appointment = await createPatientAppointment(
    request.auth.userId,
    request.validatedBody,
  );
  response.status(201).json({ appointment });
}

export async function getPatientAppointmentsController(request, response) {
  const result = await getPatientAppointments(
    request.auth.userId,
    request.validatedQuery,
  );
  response.json(result);
}

export async function getPatientAppointmentController(request, response) {
  const appointment = await getPatientAppointment(
    request.auth.userId,
    request.params.appointmentId,
  );
  response.json({ appointment });
}

export async function cancelPatientAppointmentController(request, response) {
  const appointment = await cancelPatientAppointment(
    request.auth.userId,
    request.params.appointmentId,
  );
  response.json({ appointment });
}

export async function reschedulePatientAppointmentController(request, response) {
  const appointment = await reschedulePatientAppointment(
    request.auth.userId,
    request.params.appointmentId,
    request.validatedBody,
  );
  response.json({ appointment });
}
