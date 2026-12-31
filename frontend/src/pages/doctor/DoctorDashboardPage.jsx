import { useEffect, useState } from "react";
import { FiCalendar, FiCheckCircle, FiClock } from "react-icons/fi";
import { Link } from "react-router-dom";
import PageIntro from "../../components/PageIntro.jsx";
import { doctorService } from "../../services/doctor.service.js";

function formatAppointment(value, timeZone) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(value));
}

function DoctorDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setErrorMessage("");
    doctorService
      .getDashboard()
      .then((result) => {
        if (active) setDashboard(result);
      })
      .catch(() => {
        if (active) setErrorMessage("We couldn’t load your practice overview. Please try again.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <div className="portal-page">
      <PageIntro
        eyebrow="Doctor dashboard"
        title="Your practice at a glance."
        description="Review appointment activity and keep your professional profile up to date."
      />
      {errorMessage && (
        <div className="auth-error patient-request-error" role="alert">
          {errorMessage}{" "}
          <button className="inline-retry" type="button" onClick={() => setReloadKey((key) => key + 1)}>
            Try again
          </button>
        </div>
      )}
      {isLoading ? (
        <div className="patient-loading" role="status">Loading your practice overview…</div>
      ) : dashboard && (
        <>
          {dashboard.profileStatus !== "approved" && (
            <div className="doctor-review-notice" role="status">
              <strong>
                {dashboard.profileStatus === "not_started"
                  ? "Complete your professional profile"
                  : dashboard.profileStatus === "rejected"
                    ? "Your profile needs updates"
                    : "Your profile is awaiting administrator approval"}
              </strong>
              <p>Only approved doctor profiles can receive appointment bookings.</p>
              <Link to="/doctor/profile">Manage professional profile</Link>
            </div>
          )}
          <div className="metric-grid">
            <article className="metric-card">
              <span className="metric-icon"><FiClock aria-hidden="true" /></span>
              <span className="metric-value">{dashboard.pendingCount}</span>
              <span className="metric-label">Pending requests</span>
              <small>Upcoming appointments</small>
            </article>
            <article className="metric-card">
              <span className="metric-icon"><FiCalendar aria-hidden="true" /></span>
              <span className="metric-value">{dashboard.confirmedCount}</span>
              <span className="metric-label">Confirmed visits</span>
              <small>Upcoming appointments</small>
            </article>
            <article className="metric-card">
              <span className="metric-icon"><FiCheckCircle aria-hidden="true" /></span>
              <span className="metric-value">{dashboard.completedCount}</span>
              <span className="metric-label">Completed visits</span>
              <small>All stored appointments</small>
            </article>
          </div>
          <section className="patient-appointment-section">
            <div className="patient-section-heading">
              <div><p className="eyebrow">On your calendar</p><h2>Next appointments</h2></div>
              <Link
                className="text-link"
                to={
                  dashboard.pendingCount
                    ? "/doctor/appointments?status=pending"
                    : "/doctor/appointments"
                }
              >
                {dashboard.pendingCount ? "Review requests" : "View all"}
              </Link>
            </div>
            {dashboard.nextAppointments.length ? (
              <div className="doctor-appointment-list">
                {dashboard.nextAppointments.map((appointment) => (
                  <article className="doctor-appointment-card" key={appointment.id}>
                    <div className="doctor-appointment-main">
                      <strong>
                        {appointment.patient
                          ? `${appointment.patient.firstName} ${appointment.patient.lastName}`
                          : "Patient details unavailable"}
                      </strong>
                      <span>{formatAppointment(appointment.startAt, appointment.timeZone)}</span>
                    </div>
                    <span className={`appointment-status status-${appointment.status}`}>
                      {appointment.status}
                    </span>
                    <Link
                      className="text-link"
                      to={`/doctor/patients/${appointment.id}`}
                      aria-label={`View patient details for appointment ${appointment.appointmentCode}`}
                    >
                      Patient details
                    </Link>
                  </article>
                ))}
              </div>
            ) : (
              <div className="patient-empty-state compact-empty">
                <h3>No upcoming appointments</h3>
                <p>Appointments assigned to your practice will appear here.</p>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default DoctorDashboardPage;
