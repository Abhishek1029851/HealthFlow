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

function PatientAppointmentsPage() {
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [cancelingId, setCancelingId] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    patientService
      .getAppointments({
        ...(status ? { status } : {}),
        page,
        limit: 20,
      })
      .then((response) => {
        if (active) setResult(response);
      })
      .catch(() => {
        if (active) setError("Your appointments could not be loaded. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, reloadKey, status]);

  async function cancelAppointment(appointment) {
    if (!window.confirm(`Cancel appointment ${appointment.appointmentCode}?`)) return;
    setCancelingId(appointment.id);
    setActionError("");
    try {
      await patientService.cancelAppointment(appointment.id);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setActionError(
        requestError.response?.data?.error?.message ||
          "The appointment could not be cancelled. Refresh and try again.",
      );
    } finally {
      setCancelingId("");
    }
  }

  const appointments = result?.appointments || [];

  return (
    <div className="portal-page">
      <PageIntro
        eyebrow="Your care schedule"
        title="My appointments"
        description="Review appointment requests and confirmed visits. You can cancel or reschedule future pending or confirmed appointments."
      />
      <div className="appointments-toolbar">
        <label className="form-field">
          <span className="booking-field-label">Filter by status</span>
          <select
            className="form-select"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All appointments</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
            <option value="rejected">Rejected</option>
            <option value="no_show">No show</option>
          </select>
        </label>
        <Link className="btn btn-primary-custom" to="/patient/book">
          Book an appointment
        </Link>
      </div>
      {actionError && <div className="auth-error" role="alert">{actionError}</div>}
      {error && <div className="auth-error" role="alert">{error}</div>}
      {loading ? (
        <div className="patient-loading" role="status">Loading your appointments…</div>
      ) : appointments.length ? (
        <div className="patient-appointment-list appointment-management-list">
          {appointments.map((appointment) => {
            const canChange =
              ["pending", "confirmed"].includes(appointment.status) &&
              new Date(appointment.startAt) > new Date();
            return (
              <article className="patient-appointment-card appointment-management-card" key={appointment.id}>
                <div className="patient-appointment-date">
                  <FiCalendar aria-hidden="true" />
                  <div>
                    <strong>
                      {formatAppointmentDate(appointment.startAt, result.timeZone)}
                    </strong>
                    <span>{result.timeZone || "Device time zone"}</span>
                  </div>
                </div>
                <div className="patient-appointment-provider">
                  <strong>{appointment.doctor?.name || "Provider details unavailable"}</strong>
                  <span>
                    {appointment.doctor?.specializations
                      .map((specialization) => specialization.name)
                      .join(", ") || "Specialty not available"}
                  </span>
                  <span>Code: {appointment.appointmentCode}</span>
                </div>
                <span className={`appointment-status status-${appointment.status}`}>
                  {appointment.status.replace("_", " ")}
                </span>
                <span className="patient-appointment-fee">
                  {formatConsultationFee(
                    appointment.consultationFeeCents,
                    appointment.currency,
                  )}
                </span>
                <div className="appointment-management-actions">
                  {canChange ? (
                    <>
                      <Link
                        className="text-link"
                        to={`/patient/book?reschedule=${appointment.id}`}
                      >
                        <FiClock aria-hidden="true" /> Reschedule
                      </Link>
                      <button
                        className="btn btn-outline-danger btn-sm"
                        type="button"
                        disabled={cancelingId === appointment.id}
                        onClick={() => cancelAppointment(appointment)}
                      >
                        {cancelingId === appointment.id ? "Cancelling…" : "Cancel"}
                      </button>
                    </>
                  ) : (
                    <span className="booking-help">No further actions available</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="patient-empty-state">
          <span className="patient-empty-icon"><FiCalendar aria-hidden="true" /></span>
          <h3>No appointments found</h3>
          <p>Appointments you request will appear here.</p>
        </div>
      )}
      {!loading && result?.pagination.pages > 1 && (
        <nav className="directory-pagination" aria-label="Appointment pages">
          <button
            className="btn btn-outline-secondary"
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((current) => current - 1)}
          >
            Previous
          </button>
          <span aria-live="polite">
            Page {page} of {result.pagination.pages}
          </span>
          <button
            className="btn btn-outline-secondary"
            type="button"
            disabled={page >= result.pagination.pages}
            onClick={() => setPage((current) => current + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}

export default PatientAppointmentsPage;
