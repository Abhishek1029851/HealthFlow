import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { roleHome } from "../utils/role-routes.js";

function ProtectedRoute({ role, children }) {
  const { user, status, sessionError, reloadSession } = useAuth();
  const location = useLocation();

  if (status === "loading") {
    return (
      <main className="auth-gate">
        <div className="auth-gate-card" role="status">Checking your session…</div>
      </main>
    );
  }

  if (status === "error") {
    return (
      <main className="auth-gate">
        <div className="auth-gate-card">
          <p role="alert">{sessionError}</p>
          <button className="btn btn-primary-custom" type="button" onClick={reloadSession}>
            Try again
          </button>
        </div>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.role !== role) {
    return <Navigate to={roleHome(user.role)} replace />;
  }

  return children;
}

export default ProtectedRoute;
