import { useEffect, useState } from "react";
import { FiCalendar, FiClock } from "react-icons/fi";
import { Link } from "react-router-dom";
import PageIntro from "../../components/PageIntro.jsx";
import { patientService } from "../../services/patient.service.js";
import { formatConsultationFee } from "../../utils/doctor-view.js";

function formatAppointmentDate(value, timeZone) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(value));
}

function formatFee(cents, currency) {
  return formatConsultationFee(cents, currency);
}

function AppointmentCard({ appointment, timeZone }) {
  return (
    <article className="patient-appointment-card">
      <div className="patient-appointment-date">
        <FiCalendar aria-hidden="true" />
        <div>
          <strong>{formatAppointmentDate(appointment.startAt, timeZone)}</strong>
          <span>{timeZone || "Your device time zone"}</span>
        </div>
      </div>
      <div className="patient-appointment-provider">
        <strong>{appointment.doctor?.name || "Provider details unavailable"}</strong>
        <span>
          {appointment.doctor?.specializations.map((specialty) => specialty.name).join(", ") ||
            "Specialty not available"}
        </span>
      </div>
      <span className={`appointment-status status-${appointment.status}`}>
        {appointment.status.replace("_", " ")}
      </span>
      <span className="patient-appointment-fee">
        {formatFee(appointment.consultationFeeCents, appointment.currency)}
      </span>
    </article>
  );
}

function PatientDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setErrorMessage("");

    patientService
      .getDashboard()
      .then((result) => {
        if (active) setDashboard(result);
      })
      .catch(() => {
        if (active) setErrorMessage("We couldn’t load your appointments. Please try again.");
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
        eyebrow="Patient dashboard"
        title="Your care, in one place."
        description="Review your upcoming appointments and recent care history."
      />
      {errorMessage && (
        <div className="auth-error patient-request-error" role="alert">
          {errorMessage}{" "}
          <button type="button" className="inline-retry" onClick={() => setReloadKey((key) => key + 1)}>
            Try again
          </button>
        </div>
      )}
      {isLoading ? (
        <div className="patient-loading" role="status">Loading your appointments…</div>
      ) : dashboard && (
        <>
          <div className="patient-dashboard-actions">
            <Link className="btn btn-primary-custom" to="/patient/book">Book an appointment</Link>
            <Link className="text-link" to="/patient/appointments">Manage appointments</Link>
          </div>
          <div className="metric-grid patient-metrics">
            <article className="metric-card">
              <span className="metric-icon"><FiCalendar aria-hidden="true" /></span>
              <span className="metric-value">{dashboard.upcomingCount}</span>
              <span className="metric-label">Upcoming appointments</span>
              <small>From your saved bookings</small>
            </article>
            <article className="metric-card">
              <span className="metric-icon"><FiClock aria-hidden="true" /></span>
              <span className="metric-value">{dashboard.historyCount}</span>
              <span className="metric-label">Past appointments</span>
              <small>Completed or closed visits</small>
            </article>
          </div>
          <section className="patient-appointment-section">
            <div className="patient-section-heading">
              <div><p className="eyebrow">Coming up</p><h2>Upcoming appointments</h2></div>
            </div>
            {dashboard.upcomingAppointments.length ? (
              <div className="patient-appointment-list">
                {dashboard.upcomingAppointments.map((appointment) => (
                  <AppointmentCard
                    appointment={appointment}
                    key={appointment.id}
                    timeZone={dashboard.timeZone}
                  />
                ))}
              </div>
            ) : (
              <div className="patient-empty-state">
                <span className="patient-empty-icon"><FiCalendar aria-hidden="true" /></span>
                <h3>No upcoming appointments</h3>
                <p>Appointments you book will appear here.</p>
              </div>
            )}
          </section>
          <section className="patient-appointment-section">
            <div className="patient-section-heading">
              <div><p className="eyebrow">Your care history</p><h2>Recent appointments</h2></div>
            </div>
            {dashboard.recentHistory.length ? (
              <div className="patient-appointment-list">
                {dashboard.recentHistory.map((appointment) => (
                  <AppointmentCard
                    appointment={appointment}
                    key={appointment.id}
                    timeZone={dashboard.timeZone}
                  />
                ))}
              </div>
            ) : (
              <div className="patient-empty-state compact-empty">
                <h3>No past appointments yet</h3>
                <p>Your visit history will appear here.</p>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}

export default PatientDashboardPage;
