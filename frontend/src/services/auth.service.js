import api from "./api.js";
import { refreshApiSession } from "./api.js";

export const authService = {
  async login(credentials) {
    const response = await api.post("/auth/login", credentials);
    return response.data;
  },

  async registerPatient(details) {
    const response = await api.post("/auth/register/patient", details);
    return response.data;
  },

  async registerDoctor(details) {
    const response = await api.post("/auth/register/doctor", details);
    return response.data;
  },

  async currentUser() {
    const response = await api.get("/auth/me");
    return response.data;
  },

  async refresh() {
    const response = await refreshApiSession();
    return response.data;
  },

  async restoreSession() {
    try {
      return await this.currentUser();
    } catch (error) {
      if (error.response?.status !== 401) throw error;

      try {
        await this.refresh();
        return await this.currentUser();
      } catch (refreshError) {
        if (refreshError.response?.status === 401) return null;
        throw refreshError;
      }
    }
  },

  async logout() {
    await api.post("/auth/logout");
  },
};
