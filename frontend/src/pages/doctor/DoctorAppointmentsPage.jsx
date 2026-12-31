import { useEffect, useState } from "react";
import { FiCheck, FiX } from "react-icons/fi";
import { Link, useSearchParams } from "react-router-dom";
import PageIntro from "../../components/PageIntro.jsx";
import { doctorService } from "../../services/doctor.service.js";

const statuses = ["All statuses", "pending", "confirmed", "completed", "cancelled", "rejected", "no_show"];

function formatAppointment(value, timeZone) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(value));
}

function DoctorAppointmentsPage() {
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState([]);
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [errorMessage, setErrorMessage] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actingId, setActingId] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setErrorMessage("");
    doctorService
      .getAppointments(status)
      .then((result) => {
        if (active) setAppointments(result);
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
  }, [status, reloadKey]);

  async function respondToAppointment(appointment, decision) {
    if (
      decision === "reject" &&
      !window.confirm(`Reject appointment request ${appointment.appointmentCode}?`)
    ) {
      return;
    }

    setActingId(appointment.id);
    setActionError("");
    setActionMessage("");
    try {
      if (decision === "accept") {
        await doctorService.acceptAppointment(appointment.id);
        setActionMessage("Appointment confirmed.");
      } else {
        await doctorService.rejectAppointment(appointment.id);
        setActionMessage("Appointment request rejected; the time is available again.");
      }
      setReloadKey((key) => key + 1);
    } catch (error) {
      setActionError(
        error.response?.data?.error?.message ||
          "The appointment could not be updated. Refresh and try again.",
      );
    } finally {
      setActingId("");
    }
  }

  return (
    <div className="portal-page">
      <PageIntro
        eyebrow="Appointment management"
        title="Your appointment list."
        description="Review appointment requests and upcoming visits assigned to your doctor profile. Confirm or reject pending requests."
      />
      <div className="doctor-appointment-toolbar">
        <label htmlFor="appointment-status-filter">Filter by status</label>
        <select
          id="appointment-status-filter"
          value={status || "All statuses"}
          onChange={(event) => setStatus(event.target.value === "All statuses" ? "" : event.target.value)}
        >
          {statuses.map((option) => <option key={option}>{option}</option>)}
        </select>
      </div>
      {errorMessage && (
        <div className="auth-error patient-request-error" role="alert">
          {errorMessage}{" "}
          <button className="inline-retry" type="button" onClick={() => setReloadKey((key) => key + 1)}>
            Try again
          </button>
        </div>
      )}
      {actionError && <div className="auth-error" role="alert">{actionError}</div>}
      {actionMessage && <div className="doctor-action-success" role="status">{actionMessage}</div>}
      {isLoading ? (
        <div className="patient-loading" role="status">Loading appointments…</div>
      ) : appointments.length ? (
        <div className="doctor-appointment-list">
          {appointments.map((appointment) => (
            <article className="doctor-appointment-card doctor-appointment-card-full" key={appointment.id}>
              <div className="doctor-appointment-main">
                <strong>
                  {appointment.patient
                    ? `${appointment.patient.firstName} ${appointment.patient.lastName}`
                    : "Patient details unavailable"}
                </strong>
                <span>{formatAppointment(appointment.startAt, appointment.timeZone)}</span>
                {appointment.reason && <small>Reason: {appointment.reason}</small>}
              </div>
              <span className={`appointment-status status-${appointment.status}`}>
                {appointment.status.replace("_", " ")}
              </span>
              <Link
                className="text-link"
                to={`/doctor/patients/${appointment.id}`}
                aria-label={`View patient details for appointment ${appointment.appointmentCode}`}
              >
                Patient details
              </Link>
              {appointment.status === "pending" &&
                new Date(appointment.startAt) > new Date() && (
                  <div className="doctor-appointment-actions">
                    <button
                      className="btn btn-success btn-sm"
                      type="button"
                      disabled={actingId === appointment.id}
                      onClick={() => respondToAppointment(appointment, "accept")}
                    >
                      <FiCheck aria-hidden="true" />
                      {actingId === appointment.id ? "Saving…" : "Accept"}
                    </button>
                    <button
                      className="btn btn-outline-danger btn-sm"
                      type="button"
                      disabled={actingId === appointment.id}
                      onClick={() => respondToAppointment(appointment, "reject")}
                    >
                      <FiX aria-hidden="true" /> Reject
                    </button>
                  </div>
                )}
            </article>
          ))}
        </div>
      ) : (
        <div className="patient-empty-state">
          <h3>No matching appointments</h3>
          <p>Appointments assigned to your practice will appear here.</p>
        </div>
      )}
    </div>
  );
}

export default DoctorAppointmentsPage;
