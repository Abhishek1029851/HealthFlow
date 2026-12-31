import { useEffect, useState } from "react";
import { FiCalendar } from "react-icons/fi";
import PageIntro from "../../components/PageIntro.jsx";
import { adminService } from "../../services/admin.service.js";

const appointmentStatuses = [
  ["", "All statuses"],
  ["pending", "Pending"],
  ["confirmed", "Confirmed"],
  ["completed", "Completed"],
  ["cancelled", "Cancelled"],
  ["rejected", "Rejected"],
  ["no_show", "No show"],
];

function formatAppointment(value, timeZone) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(value));
}

function formatFee(cents, currency) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: currency || "USD",
  }).format((cents || 0) / 100);
}

function AdminAppointmentsPage() {
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    adminService
      .getAppointments({
        ...(status ? { status } : {}),
        ...(search ? { q: search } : {}),
        page,
        limit: 20,
      })
      .then((response) => {
        if (active) setResult(response);
      })
      .catch(() => {
        if (active) setError("Appointment records could not be loaded. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, reloadKey, search, status]);

  function applySearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  const appointments = result?.appointments || [];

  return (
    <div className="portal-page">
      <PageIntro
        eyebrow="Appointment monitoring"
        title="Platform appointments"
        description="Review appointment statuses, participants, scheduled times, and fee snapshots. This admin view is read-only; patient and doctor workflows control booking changes."
      />
      <form className="admin-toolbar admin-search-toolbar" onSubmit={applySearch}>
        <label className="form-field admin-search-field">
          <span className="booking-field-label">Search appointment code</span>
          <span className="admin-search-input">
            <FiCalendar aria-hidden="true" />
            <input
              className="form-control"
              type="search"
              maxLength="80"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="HF-…"
            />
          </span>
        </label>
        <label className="form-field">
          <span className="booking-field-label">Appointment status</span>
          <select
            className="form-select"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            {appointmentStatuses.map(([value, label]) => (
              <option value={value} key={value || "all"}>{label}</option>
            ))}
          </select>
        </label>
        <button className="btn btn-primary-custom" type="submit">Search</button>
        <span className="admin-result-count">
          {result ? `${result.pagination.total.toLocaleString()} appointments` : ""}
        </span>
      </form>
      {error && (
        <div className="auth-error" role="alert">
          {error}{" "}
          <button className="inline-retry" type="button" onClick={() => setReloadKey((key) => key + 1)}>
            Try again
          </button>
        </div>
      )}
      {loading ? (
        <div className="patient-loading" role="status">Loading appointment records…</div>
      ) : appointments.length ? (
        <div className="admin-record-list">
          {appointments.map((appointment) => (
            <article className="admin-record-card admin-appointment-card" key={appointment.id}>
              <div className="admin-record-heading">
                <div>
                  <h2>{appointment.appointmentCode}</h2>
                  <p>{formatAppointment(appointment.startAt, appointment.timeZone)}</p>
                </div>
                <span className={`appointment-status status-${appointment.status}`}>
                  {appointment.status.replace("_", " ")}
                </span>
              </div>
              <div className="admin-record-facts">
                <span><strong>Patient</strong>{appointment.patient?.name || "Patient unavailable"}</span>
                <span><strong>Doctor</strong>{appointment.doctor?.name || "Doctor unavailable"}</span>
                <span><strong>Specialties</strong>{appointment.doctor?.specializations?.join(", ") || "Not available"}</span>
                <span><strong>Duration</strong>{Math.round((new Date(appointment.endAt) - new Date(appointment.startAt)) / 60000)} minutes</span>
                <span><strong>Fee snapshot</strong>{formatFee(appointment.consultationFeeCents, appointment.currency)}</span>
                <span><strong>Time zone</strong>{appointment.timeZone}</span>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="patient-empty-state">
          <h3>No matching appointments</h3>
          <p>Try a different status or appointment code.</p>
        </div>
      )}
      {!loading && result?.pagination.pages > 1 && (
        <nav className="directory-pagination" aria-label="Appointment pages">
          <button className="btn btn-outline-secondary" type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>
            Previous
          </button>
          <span aria-live="polite">Page {page} of {result.pagination.pages}</span>
          <button className="btn btn-outline-secondary" type="button" disabled={page >= result.pagination.pages} onClick={() => setPage((current) => current + 1)}>
            Next
          </button>
        </nav>
      )}
    </div>
  );
}

export default AdminAppointmentsPage;
