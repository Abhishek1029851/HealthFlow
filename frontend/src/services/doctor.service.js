import api from "./api.js";

export const doctorService = {
  async listDoctors(filters = {}) {
    const response = await api.get("/doctors", { params: filters });
    return response.data;
  },

  async getPublicProfile(doctorId) {
    const response = await api.get(`/doctors/${doctorId}`);
    return response.data.profile;
  },

  async getProfile() {
    const response = await api.get("/doctors/me/profile");
    return response.data.profile;
  },

  async updateProfile(profile) {
    const response = await api.put("/doctors/me/profile", profile);
    return response.data.profile;
  },

  async getAvailability() {
    const response = await api.get("/doctors/me/availability");
    return response.data.schedules;
  },

  async saveAvailability(schedule) {
    const response = await api.put("/doctors/me/availability", schedule);
    return response.data.schedule;
  },

  async getDashboard() {
    const response = await api.get("/doctors/me/dashboard");
    return response.data.dashboard;
  },

  async getAppointments(status) {
    const response = await api.get("/doctors/me/appointments", {
      params: status ? { status } : undefined,
    });
    return response.data.appointments;
  },

  async getConsultations() {
    const response = await api.get("/doctors/me/consultations");
    return response.data.appointments;
  },

  async getConsultation(appointmentId) {
    const response = await api.get(
      `/doctors/me/consultations/${appointmentId}`,
    );
    return response.data;
  },

  async startConsultation(appointmentId) {
    const response = await api.post(
      `/doctors/me/appointments/${appointmentId}/consultation/start`,
    );
    return response.data;
  },

  async updateClinicalNotes(appointmentId, clinicalNotes) {
    const response = await api.patch(
      `/doctors/me/consultations/${appointmentId}/notes`,
      { clinicalNotes },
    );
    return response.data;
  },

  async createPrescription(appointmentId, prescription) {
    const response = await api.post(
      `/doctors/me/consultations/${appointmentId}/prescriptions`,
      prescription,
    );
    return response.data;
  },

  async completeConsultation(appointmentId) {
    const response = await api.post(
      `/doctors/me/consultations/${appointmentId}/complete`,
    );
    return response.data;
  },

  async getPrescriptions() {
    const response = await api.get("/doctors/me/prescriptions");
    return response.data.prescriptions;
  },

  async acceptAppointment(appointmentId) {
    const response = await api.post(
      `/doctors/me/appointments/${appointmentId}/accept`,
    );
    return response.data.appointment;
  },

  async rejectAppointment(appointmentId) {
    const response = await api.post(
      `/doctors/me/appointments/${appointmentId}/reject`,
    );
    return response.data.appointment;
  },

  async getAppointmentPatient(appointmentId) {
    const response = await api.get(
      `/doctors/me/appointments/${appointmentId}/patient`,
    );
    return response.data;
  },

  async getSpecializations() {
    const response = await api.get("/specializations");
    return response.data.specializations;
  },
};
