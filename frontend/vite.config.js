import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const environment = loadEnv(mode, process.cwd(), "VITE_");
  if (mode === "production") {
    let apiUrl;
    try {
      apiUrl = new URL(environment.VITE_API_URL);
    } catch {
      throw new Error("Set VITE_API_URL to the deployed HTTPS API origin ending in /api.");
    }

    if (
      apiUrl.protocol !== "https:" ||
      !/\/api$/.test(apiUrl.pathname.replace(/\/+$/, ""))
    ) {
      throw new Error("VITE_API_URL must use HTTPS and include the /api path.");
    }
  }

  return {
    plugins: [react()],
    server: {
      port: 5173,
      proxy: {
        "/api": "http://localhost:5000",
      },
    },
  };
});
