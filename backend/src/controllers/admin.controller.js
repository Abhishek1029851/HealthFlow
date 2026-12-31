import {
  createAdminSpecialization,
  getAdminDashboard,
  listAdminAppointments,
  listAdminDoctors,
  listAdminPatients,
  listAdminSpecializations,
  reviewAdminDoctor,
  setAdminDoctorAccountStatus,
  setAdminPatientAccountStatus,
  updateAdminSpecialization,
} from "../services/admin.service.js";

export async function getAdminDashboardController(_request, response) {
  const dashboard = await getAdminDashboard();
  response.json({ dashboard });
}

export async function listAdminDoctorsController(request, response) {
  const result = await listAdminDoctors(request.validatedQuery);
  response.json(result);
}

export async function reviewAdminDoctorController(request, response) {
  const doctor = await reviewAdminDoctor(
    request.auth.userId,
    request.params.doctorId,
    request.validatedBody,
  );
  response.json({ doctor });
}

export async function setAdminDoctorAccountStatusController(request, response) {
  const account = await setAdminDoctorAccountStatus(
    request.params.doctorId,
    request.validatedBody.accountStatus,
  );
  response.json({ account });
}

export async function listAdminPatientsController(request, response) {
  const result = await listAdminPatients(request.validatedQuery);
  response.json(result);
}

export async function setAdminPatientAccountStatusController(request, response) {
  const account = await setAdminPatientAccountStatus(
    request.params.patientId,
    request.validatedBody.accountStatus,
  );
  response.json({ account });
}

export async function listAdminAppointmentsController(request, response) {
  const result = await listAdminAppointments(request.validatedQuery);
  response.json(result);
}

export async function listAdminSpecializationsController(_request, response) {
  const specializations = await listAdminSpecializations();
  response.json({ specializations });
}

export async function createAdminSpecializationController(request, response) {
  const specialization = await createAdminSpecialization(request.validatedBody);
  response.status(201).json({ specialization });
}

export async function updateAdminSpecializationController(request, response) {
  const specialization = await updateAdminSpecialization(
    request.params.specializationId,
    request.validatedBody,
  );
  response.json({ specialization });
}
