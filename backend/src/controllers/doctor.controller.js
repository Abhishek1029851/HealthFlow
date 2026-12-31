import {
  getDoctorAppointments,
  getDoctorDashboard,
  getDoctorPatientDetails,
  getDoctorProfile,
  getWeeklyAvailability,
  respondToDoctorAppointment,
  saveWeeklyAvailability,
  updateDoctorProfile,
} from "../services/doctor.service.js";
import {
  getPublicDoctorProfile,
  searchApprovedDoctors,
} from "../services/doctor-discovery.service.js";

export async function getDoctorProfileController(request, response) {
  const profile = await getDoctorProfile(request.auth.userId);
  response.json({ profile });
}

export async function updateDoctorProfileController(request, response) {
  const profile = await updateDoctorProfile(
    request.auth.userId,
    request.validatedBody,
  );
  response.json({ profile });
}

export async function getDoctorAvailabilityController(request, response) {
  const schedules = await getWeeklyAvailability(request.auth.userId);
  response.json({ schedules });
}

export async function saveDoctorAvailabilityController(request, response) {
  const schedule = await saveWeeklyAvailability(
    request.auth.userId,
    request.validatedBody,
  );
  response.json({ schedule });
}

export async function getDoctorAppointmentsController(request, response) {
  const status =
    typeof request.query.status === "string" ? request.query.status : undefined;
  const appointments = await getDoctorAppointments(request.auth.userId, status);
  response.json({ appointments });
}

export async function acceptDoctorAppointmentController(request, response) {
  const appointment = await respondToDoctorAppointment(
    request.auth.userId,
    request.params.appointmentId,
    "accept",
  );
  response.json({ appointment });
}

export async function rejectDoctorAppointmentController(request, response) {
  const appointment = await respondToDoctorAppointment(
    request.auth.userId,
    request.params.appointmentId,
    "reject",
  );
  response.json({ appointment });
}

export async function getDoctorPatientDetailsController(request, response) {
  const details = await getDoctorPatientDetails(
    request.auth.userId,
    request.params.appointmentId,
  );
  response.json(details);
}

export async function getDoctorDashboardController(request, response) {
  const dashboard = await getDoctorDashboard(request.auth.userId);
  response.json({ dashboard });
}

export async function searchDoctorsController(request, response) {
  const result = await searchApprovedDoctors(request.validatedQuery);
  response.json(result);
}

export async function getPublicDoctorProfileController(request, response) {
  const profile = await getPublicDoctorProfile(request.params.doctorId);
  response.json({ profile });
}
