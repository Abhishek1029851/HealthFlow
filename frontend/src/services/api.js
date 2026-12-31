import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/api",
  timeout: 10000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

let refreshRequest;

export function refreshApiSession() {
  if (!refreshRequest) {
    refreshRequest = api
      .post("/auth/refresh")
      .finally(() => {
        refreshRequest = undefined;
      });
  }
  return refreshRequest;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    const isAuthEndpoint =
      typeof request?.url === "string" &&
      /\/auth\/(login|logout|refresh|me|register\/(patient|doctor))(?:\?|$)/.test(
        request.url,
      );

    if (error.response?.status !== 401 || !request || request._authRetry || isAuthEndpoint) {
      return Promise.reject(error);
    }

    request._authRetry = true;
    try {
      await refreshApiSession();
      return await api(request);
    } catch (refreshError) {
      if (refreshError.response?.status === 401) {
        window.dispatchEvent(new Event("healthflow:session-expired"));
      }
      return Promise.reject(refreshError);
    }
  },
);

export default api;
