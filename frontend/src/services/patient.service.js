import api from "./api.js";

export const patientService = {
  async getProfile() {
    const response = await api.get("/patients/me/profile");
    return response.data.profile;
  },

  async updateProfile(profile) {
    const response = await api.patch("/patients/me/profile", profile);
    return response.data.profile;
  },

  async getDashboard() {
    const response = await api.get("/patients/me/dashboard");
    return response.data.dashboard;
  },

  async getAppointments(filters = {}) {
    const response = await api.get("/patients/me/appointments", {
      params: filters,
    });
    return response.data;
  },

  async getConsultations() {
    const response = await api.get("/patients/me/consultations");
    return response.data.appointments;
  },

  async getConsultation(appointmentId) {
    const response = await api.get(
      `/patients/me/consultations/${appointmentId}`,
    );
    return response.data;
  },

  async getAppointment(appointmentId) {
    const response = await api.get(
      `/patients/me/appointments/${appointmentId}`,
    );
    return response.data.appointment;
  },

  async getBookingAvailability(doctorId, date) {
    const response = await api.get("/patients/booking-availability", {
      params: { doctorId, date },
    });
    return response.data.availability;
  },

  async createAppointment(appointment) {
    const response = await api.post("/patients/appointments", appointment);
    return response.data.appointment;
  },

  async cancelAppointment(appointmentId) {
    const response = await api.post(
      `/patients/appointments/${appointmentId}/cancel`,
    );
    return response.data.appointment;
  },

  async rescheduleAppointment(appointmentId, schedule) {
    const response = await api.patch(
      `/patients/appointments/${appointmentId}/reschedule`,
      schedule,
    );
    return response.data.appointment;
  },
};
