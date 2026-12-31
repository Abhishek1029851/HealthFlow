import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { authService } from "../services/auth.service.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading");
  const [sessionError, setSessionError] = useState("");

  const reloadSession = useCallback(async () => {
    setStatus("loading");
    setSessionError("");
    try {
      const result = await authService.restoreSession();
      setUser(result?.user || null);
      setStatus("ready");
    } catch {
      setUser(null);
      setSessionError("We couldn’t verify your session. Check the connection and try again.");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    void reloadSession();
  }, [reloadSession]);

  useEffect(() => {
    function handleSessionExpired() {
      setUser(null);
      setSessionError("");
      setStatus("ready");
    }

    window.addEventListener("healthflow:session-expired", handleSessionExpired);
    return () => {
      window.removeEventListener("healthflow:session-expired", handleSessionExpired);
    };
  }, []);

  const completeAuthentication = useCallback(async (request) => {
    const result = await request;
    setUser(result.user);
    setSessionError("");
    setStatus("ready");
    return result;
  }, []);

  const login = useCallback(
    (credentials) => completeAuthentication(authService.login(credentials)),
    [completeAuthentication],
  );
  const registerPatient = useCallback(
    (details) => completeAuthentication(authService.registerPatient(details)),
    [completeAuthentication],
  );
  const registerDoctor = useCallback(
    (details) => completeAuthentication(authService.registerDoctor(details)),
    [completeAuthentication],
  );

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
    setSessionError("");
    setStatus("ready");
  }, []);

  const value = useMemo(
    () => ({
      user,
      status,
      sessionError,
      reloadSession,
      login,
      registerPatient,
      registerDoctor,
      logout,
    }),
    [
      user,
      status,
      sessionError,
      reloadSession,
      login,
      registerPatient,
      registerDoctor,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}
