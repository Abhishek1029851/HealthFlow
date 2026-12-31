import { useEffect, useState } from "react";
import { FiSearch, FiUser } from "react-icons/fi";
import PageIntro from "../../components/PageIntro.jsx";
import { adminService } from "../../services/admin.service.js";

function AdminPatientsPage() {
  const [result, setResult] = useState(null);
  const [accountStatus, setAccountStatus] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actingId, setActingId] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    adminService
      .getPatients({
        ...(accountStatus ? { accountStatus } : {}),
        ...(search ? { q: search } : {}),
        page,
        limit: 20,
      })
      .then((response) => {
        if (active) setResult(response);
      })
      .catch(() => {
        if (active) setError("Patient accounts could not be loaded. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [accountStatus, page, reloadKey, search]);

  async function changeAccountStatus(patient) {
    const nextStatus =
      patient.accountStatus === "active" ? "suspended" : "active";
    if (
      !window.confirm(
        `${nextStatus === "suspended" ? "Suspend" : "Reactivate"} ${patient.firstName} ${patient.lastName}'s account? Existing sessions will be revoked.`,
      )
    ) {
      return;
    }
    setActingId(patient.id);
    setActionError("");
    setActionMessage("");
    try {
      await adminService.setPatientAccountStatus(patient.id, nextStatus);
      setActionMessage(`Patient account ${nextStatus}.`);
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setActionError(
        requestError.response?.data?.error?.message ||
          "The patient account status could not be changed.",
      );
    } finally {
      setActingId("");
    }
  }

  function applySearch(event) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  const patients = result?.patients || [];

  return (
    <div className="portal-page">
      <PageIntro
        eyebrow="Patient administration"
        title="Manage patient accounts"
        description="Find patient accounts and suspend or reactivate access. Medical consultation notes and prescriptions are not shown in this account list."
      />
      <form className="admin-toolbar admin-search-toolbar" onSubmit={applySearch}>
        <label className="form-field admin-search-field">
          <span className="booking-field-label">Search name or email</span>
          <span className="admin-search-input">
            <FiSearch aria-hidden="true" />
            <input
              className="form-control"
              type="search"
              maxLength="80"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search patient accounts"
            />
          </span>
        </label>
        <label className="form-field">
          <span className="booking-field-label">Account status</span>
          <select
            className="form-select"
            value={accountStatus}
            onChange={(event) => {
              setAccountStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All accounts</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </label>
        <button className="btn btn-primary-custom" type="submit">Search</button>
        <span className="admin-result-count">
          {result ? `${result.pagination.total.toLocaleString()} patients` : ""}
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
      {actionError && <div className="auth-error" role="alert">{actionError}</div>}
      {actionMessage && <div className="profile-success" role="status">{actionMessage}</div>}
      {loading ? (
        <div className="patient-loading" role="status">Loading patient accounts…</div>
      ) : patients.length ? (
        <div className="admin-record-list">
          {patients.map((patient) => (
            <article className="admin-record-card" key={patient.id}>
              <div className="admin-record-heading">
                <div className="admin-person-heading">
                  <span className="admin-person-icon"><FiUser aria-hidden="true" /></span>
                  <div>
                    <h2>{patient.firstName} {patient.lastName}</h2>
                    <p>{patient.email}</p>
                  </div>
                </div>
                <span className={`admin-account-status account-${patient.accountStatus}`}>
                  {patient.accountStatus}
                </span>
              </div>
              <div className="admin-record-facts">
                <span><strong>Phone</strong>{patient.phoneNumber || "Not provided"}</span>
                <span><strong>Time zone</strong>{patient.timeZone || "Not set"}</span>
                <span><strong>Account created</strong>{new Date(patient.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="admin-record-actions">
                <button
                  className={patient.accountStatus === "active" ? "btn btn-outline-danger btn-sm" : "btn btn-outline-success btn-sm"}
                  type="button"
                  disabled={Boolean(actingId)}
                  onClick={() => changeAccountStatus(patient)}
                >
                  {actingId === patient.id
                    ? "Saving…"
                    : patient.accountStatus === "active"
                      ? "Suspend account"
                      : "Reactivate account"}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="patient-empty-state">
          <h3>No matching patient accounts</h3>
          <p>Try a different search or account status.</p>
        </div>
      )}
      {!loading && result?.pagination.pages > 1 && (
        <nav className="directory-pagination" aria-label="Patient account pages">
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

export default AdminPatientsPage;
