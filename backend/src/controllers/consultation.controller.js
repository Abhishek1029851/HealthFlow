import {
  completeDoctorConsultation,
  createDoctorPrescription,
  getDoctorConsultation,
  getDoctorConsultationAppointments,
  getPatientConsultation,
  getPatientConsultationAppointments,
  listDoctorPrescriptions,
  startDoctorConsultation,
  updateDoctorClinicalNotes,
} from "../services/consultation.service.js";

export async function listPatientConsultationsController(request, response) {
  const appointments = await getPatientConsultationAppointments(request.auth.userId);
  response.json({ appointments });
}

export async function getPatientConsultationController(request, response) {
  const details = await getPatientConsultation(
    request.auth.userId,
    request.params.appointmentId,
  );
  response.json(details);
}

export async function listDoctorConsultationsController(request, response) {
  const appointments = await getDoctorConsultationAppointments(request.auth.userId);
  response.json({ appointments });
}

export async function getDoctorConsultationController(request, response) {
  const details = await getDoctorConsultation(
    request.auth.userId,
    request.params.appointmentId,
  );
  response.json(details);
}

export async function startDoctorConsultationController(request, response) {
  const details = await startDoctorConsultation(
    request.auth.userId,
    request.params.appointmentId,
  );
  response.json(details);
}

export async function updateDoctorClinicalNotesController(request, response) {
  const details = await updateDoctorClinicalNotes(
    request.auth.userId,
    request.params.appointmentId,
    request.validatedBody.clinicalNotes,
  );
  response.json(details);
}

export async function createDoctorPrescriptionController(request, response) {
  const details = await createDoctorPrescription(
    request.auth.userId,
    request.params.appointmentId,
    request.validatedBody,
  );
  response.status(201).json(details);
}

export async function completeDoctorConsultationController(request, response) {
  const details = await completeDoctorConsultation(
    request.auth.userId,
    request.params.appointmentId,
  );
  response.json(details);
}

export async function listDoctorPrescriptionsController(request, response) {
  const prescriptions = await listDoctorPrescriptions(request.auth.userId);
  response.json({ prescriptions });
}
