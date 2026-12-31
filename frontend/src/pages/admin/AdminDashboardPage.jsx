import { useEffect, useState } from "react";
import {
  FiCalendar,
  FiCheckCircle,
  FiUsers,
} from "react-icons/fi";
import { Link } from "react-router-dom";
import PageIntro from "../../components/PageIntro.jsx";
import { adminService } from "../../services/admin.service.js";

function AdminDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    adminService
      .getDashboard()
      .then((result) => {
        if (active) setDashboard(result);
      })
      .catch(() => {
        if (active) setError("Platform statistics could not be loaded. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  const metrics = [
    ["Patients", dashboard?.totalPatients, FiUsers],
    ["Doctor profiles", dashboard?.totalDoctors, FiUsers],
    ["Appointments", dashboard?.totalAppointments, FiCalendar],
    ["Doctor approvals pending", dashboard?.pendingDoctorApprovals, FiCheckCircle],
    ["Appointment requests pending", dashboard?.pendingAppointments, FiCalendar],
    ["Specializations", dashboard?.totalSpecializations, FiCheckCircle],
  ];

  return (
    <div className="portal-page">
      <PageIntro
        eyebrow="Platform management"
        title="HealthFlow overview"
        description="Monitor platform activity and move directly to the records that need administration."
      />
      {error && (
        <div className="auth-error" role="alert">
          {error}{" "}
          <button className="inline-retry" type="button" onClick={() => setReloadKey((key) => key + 1)}>
            Try again
          </button>
        </div>
      )}
      {loading ? (
        <div className="patient-loading" role="status">Loading platform statistics…</div>
      ) : dashboard && (
        <div className="metric-grid admin-metric-grid">
          {metrics.map(([label, value, Icon]) => (
            <article className="metric-card" key={label}>
              <span className="metric-icon"><Icon aria-hidden="true" /></span>
              <span className="metric-value">{Number(value || 0).toLocaleString()}</span>
              <span className="metric-label">{label}</span>
              <small>Live database count</small>
            </article>
          ))}
        </div>
      )}
      <div className="admin-quick-links">
        <Link className="portal-action-card" to="/admin/doctors">
          <span>Review doctor registrations</span>
          {dashboard && <strong>{dashboard.pendingDoctorApprovals} pending</strong>}
        </Link>
        <Link className="portal-action-card" to="/admin/patients">
          <span>Manage patient accounts</span>
          <FiUsers aria-hidden="true" />
        </Link>
        <Link className="portal-action-card" to="/admin/appointments">
          <span>Monitor appointments</span>
          <FiCalendar aria-hidden="true" />
        </Link>
        <Link className="portal-action-card" to="/admin/specializations">
          <span>Manage specializations</span>
          <FiCheckCircle aria-hidden="true" />
        </Link>
      </div>
    </div>
  );
}

export default AdminDashboardPage;
