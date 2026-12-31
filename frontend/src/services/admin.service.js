import api from "./api.js";

export const adminService = {
  async getDashboard() {
    const response = await api.get("/admin/dashboard");
    return response.data.dashboard;
  },

  async getDoctors(filters = {}) {
    const response = await api.get("/admin/doctors", { params: filters });
    return response.data;
  },

  async reviewDoctor(doctorId, review) {
    const response = await api.patch(
      `/admin/doctors/${doctorId}/review`,
      review,
    );
    return response.data.doctor;
  },

  async setDoctorAccountStatus(doctorId, accountStatus) {
    const response = await api.patch(
      `/admin/doctors/${doctorId}/account-status`,
      { accountStatus },
    );
    return response.data.account;
  },

  async getPatients(filters = {}) {
    const response = await api.get("/admin/patients", { params: filters });
    return response.data;
  },

  async setPatientAccountStatus(patientId, accountStatus) {
    const response = await api.patch(
      `/admin/patients/${patientId}/account-status`,
      { accountStatus },
    );
    return response.data.account;
  },

  async getAppointments(filters = {}) {
    const response = await api.get("/admin/appointments", { params: filters });
    return response.data;
  },

  async getSpecializations() {
    const response = await api.get("/admin/specializations");
    return response.data.specializations;
  },

  async createSpecialization(specialization) {
    const response = await api.post("/admin/specializations", specialization);
    return response.data.specialization;
  },

  async updateSpecialization(specializationId, specialization) {
    const response = await api.patch(
      `/admin/specializations/${specializationId}`,
      specialization,
    );
    return response.data.specialization;
  },
};
