import { useEffect, useState } from "react";
import { FiCheck, FiX } from "react-icons/fi";
import PageIntro from "../../components/PageIntro.jsx";
import { adminService } from "../../services/admin.service.js";

const reviewFilters = [
  ["", "All profiles"],
  ["pending", "Pending review"],
  ["approved", "Approved"],
  ["rejected", "Rejected"],
];

function formatFee(cents, currency) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: currency || "USD",
  }).format((cents || 0) / 100);
}

function AdminDoctorsPage() {
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actingId, setActingId] = useState("");
  const [rejectingId, setRejectingId] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    adminService
      .getDoctors({ ...(status ? { registrationStatus: status } : {}), page, limit: 20 })
      .then((response) => {
        if (active) setResult(response);
      })
      .catch(() => {
        if (active) setError("Doctor profiles could not be loaded. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [page, reloadKey, status]);

  async function reviewDoctor(doctor, decision, reason = "") {
    const doctorName =
      [doctor.user?.firstName, doctor.user?.lastName].filter(Boolean).join(" ") ||
      "this doctor";
    if (
      decision === "approve" &&
      !window.confirm(`Approve ${doctorName}'s profile?`)
    ) {
      return;
    }
    setActingId(doctor.id);
    setActionError("");
    setActionMessage("");
    try {
      await adminService.reviewDoctor(doctor.id, {
        decision,
        rejectionReason: reason,
      });
      setRejectingId("");
      setRejectionReason("");
      setActionMessage(
        decision === "approve"
          ? "Doctor profile approved. It can now appear in public discovery if the account is active."
          : "Doctor profile rejected and the reason was recorded.",
      );
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setActionError(
        requestError.response?.data?.error?.message ||
          "The doctor profile could not be reviewed.",
      );
    } finally {
      setActingId("");
    }
  }

  async function changeAccountStatus(doctor) {
    const accountStatus =
      doctor.user.accountStatus === "active" ? "suspended" : "active";
    if (
      !window.confirm(
        `${accountStatus === "suspended" ? "Suspend" : "Reactivate"} this doctor account? Existing sessions will be revoked.`,
      )
    ) {
      return;
    }
    setActingId(doctor.id);
    setActionError("");
    setActionMessage("");
    try {
      await adminService.setDoctorAccountStatus(doctor.id, accountStatus);
      setActionMessage(`Doctor account ${accountStatus}.`);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setActionError(
        requestError.response?.data?.error?.message ||
          "The doctor account status could not be changed.",
      );
    } finally {
      setActingId("");
    }
  }

  function submitRejection(event, doctor) {
    event.preventDefault();
    const reason = rejectionReason.trim();
    if (!reason) {
      setActionError("Add a short reason before rejecting this profile.");
      return;
    }
    reviewDoctor(doctor, "reject", reason);
  }

  const doctors = result?.doctors || [];

  return (
    <div className="portal-page">
      <PageIntro
        eyebrow="Doctor administration"
        title="Review doctor profiles"
        description="Approve profiles before they appear in public discovery, or suspend an account when it should no longer access the platform."
      />
      <div className="admin-toolbar">
        <label className="form-field">
          <span className="booking-field-label">Profile status</span>
          <select
            className="form-select"
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
              setRejectingId("");
            }}
          >
            {reviewFilters.map(([value, label]) => (
              <option value={value} key={value || "all"}>{label}</option>
            ))}
          </select>
        </label>
        <span className="admin-result-count">
          {result ? `${result.pagination.total.toLocaleString()} profiles` : ""}
        </span>
      </div>
      {error && (
        <div className="auth-error" role="alert">
          {error}{" "}
          <button className="inline-retry" type="button" onClick={() => setReloadKey((key) => key + 1)}>
            Try again
          </button>
        </div>
      )}
      {actionError && <div className="auth-error" role="alert">{actionError}</div>}
      {actionMessage && <div className="profile-success" role="status">{actionMessage}</div>}
      {loading ? (
        <div className="patient-loading" role="status">Loading doctor profiles…</div>
      ) : doctors.length ? (
        <div className="admin-record-list">
          {doctors.map((doctor) => (
            <article className="admin-record-card" key={doctor.id}>
              <div className="admin-record-heading">
                <div>
                  <h2>
                    {doctor.user
                      ? `${doctor.user.firstName} ${doctor.user.lastName}`
                      : "Doctor account unavailable"}
                  </h2>
                  <p>{doctor.user?.email || "No email available"}</p>
                </div>
                <div className="admin-status-group">
                  <span className={`appointment-status status-${doctor.registrationStatus}`}>
                    {doctor.registrationStatus}
                  </span>
                  <span className={`admin-account-status account-${doctor.user?.accountStatus || "unknown"}`}>
                    Account {doctor.user?.accountStatus || "unavailable"}
                  </span>
                </div>
              </div>
              <div className="admin-record-facts">
                <span><strong>Specialties</strong>{doctor.specializations.map((item) => item.name).join(", ") || "Not set"}</span>
                <span><strong>Experience</strong>{doctor.yearsExperience} years</span>
                <span><strong>Fee</strong>{formatFee(doctor.consultationFeeCents, doctor.currency)}</span>
                <span><strong>Location</strong>{[doctor.location?.city, doctor.location?.region, doctor.location?.country].filter(Boolean).join(", ") || "Not set"}</span>
                <span><strong>Time zone</strong>{doctor.timeZone}</span>
                <span><strong>Qualifications</strong>{(doctor.qualifications || []).join(", ") || "Not set"}</span>
              </div>
              {doctor.bio && <p className="admin-record-description">{doctor.bio}</p>}
              {doctor.rejectionReason && (
                <p className="admin-rejection-reason">
                  <strong>Previous review reason:</strong> {doctor.rejectionReason}
                </p>
              )}
              {doctor.registrationStatus === "pending" && (
                <div className="admin-record-actions">
                  <button
                    className="btn btn-success btn-sm"
                    type="button"
                    disabled={Boolean(actingId)}
                    onClick={() => reviewDoctor(doctor, "approve")}
                  >
                    <FiCheck aria-hidden="true" />
                    {actingId === doctor.id ? "Saving…" : "Approve"}
                  </button>
                  <button
                    className="btn btn-outline-danger btn-sm"
                    type="button"
                    disabled={Boolean(actingId)}
                    onClick={() => {
                      setRejectingId((current) => current === doctor.id ? "" : doctor.id);
                      setRejectionReason("");
                      setActionError("");
                    }}
                  >
                    <FiX aria-hidden="true" /> Reject
                  </button>
                </div>
              )}
              {rejectingId === doctor.id && (
                <form
                  className="admin-rejection-form"
                  onSubmit={(event) => submitRejection(event, doctor)}
                >
                  <label className="form-field">
                    <span className="booking-field-label">Reason for rejection</span>
                    <textarea
                      className="form-control"
                      rows="2"
                      maxLength="500"
                      required
                      value={rejectionReason}
                      onChange={(event) => setRejectionReason(event.target.value)}
                    />
                  </label>
                  <button
                    className="btn btn-outline-danger btn-sm"
                    type="submit"
                    disabled={Boolean(actingId)}
                  >
                    {actingId === doctor.id ? "Saving…" : "Confirm rejection"}
                  </button>
                </form>
              )}
              {doctor.user && (
                <div className="admin-record-actions admin-account-action">
                  <button
                    className={doctor.user.accountStatus === "active" ? "btn btn-outline-danger btn-sm" : "btn btn-outline-success btn-sm"}
                    type="button"
                    disabled={Boolean(actingId)}
                    onClick={() => changeAccountStatus(doctor)}
                  >
                    {doctor.user.accountStatus === "active" ? "Suspend account" : "Reactivate account"}
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="patient-empty-state">
          <h3>No doctor profiles found</h3>
          <p>Profiles matching this review filter will appear here.</p>
        </div>
      )}
      {!loading && result?.pagination.pages > 1 && (
        <nav className="directory-pagination" aria-label="Doctor profile pages">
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

export default AdminDoctorsPage;
