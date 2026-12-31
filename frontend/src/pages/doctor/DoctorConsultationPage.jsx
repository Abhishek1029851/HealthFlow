import { useEffect, useState } from "react";
import { FiCalendar, FiCheckCircle, FiClock } from "react-icons/fi";
import { useSearchParams } from "react-router-dom";
import PageIntro from "../../components/PageIntro.jsx";
import { doctorService } from "../../services/doctor.service.js";

function formatAppointment(value, timeZone) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(value));
}

function DoctorConsultationPage() {
  const [searchParams] = useSearchParams();
  const [appointments, setAppointments] = useState([]);
  const [selectedId, setSelectedId] = useState(searchParams.get("appointmentId") || "");
  const [details, setDetails] = useState(null);
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [prescription, setPrescription] = useState({
    medication: "",
    dosage: "",
    route: "",
    frequency: "",
    duration: "",
    instructions: "",
    notes: "",
  });
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState("");
  const [detailsError, setDetailsError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [busyAction, setBusyAction] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    doctorService
      .getConsultations()
      .then((result) => {
        if (!active) return;
        setAppointments(result);
        setSelectedId((current) =>
          result.some((item) => item.id === current) ? current : result[0]?.id || "",
        );
      })
      .catch(() => {
        if (active) setError("Consultation appointments could not be loaded. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  useEffect(() => {
    if (!selectedId) {
      setDetails(null);
      return undefined;
    }
    let active = true;
    setDetailsLoading(true);
    setDetailsError("");
    doctorService
      .getConsultation(selectedId)
      .then((result) => {
        if (active) {
          setDetails(result);
          setClinicalNotes(result.consultation?.clinicalNotes || "");
        }
      })
      .catch((requestError) => {
        if (active) {
          setDetailsError(
            requestError.response?.data?.error?.message ||
              "This consultation record could not be loaded.",
          );
        }
      })
      .finally(() => {
        if (active) setDetailsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedId, reloadKey]);

  function applyDetails(result, message) {
    setDetails(result);
    setClinicalNotes(result.consultation?.clinicalNotes || "");
    setActionMessage(message);
    setActionError("");
    setReloadKey((key) => key + 1);
  }

  async function startConsultation() {
    setBusyAction("start");
    setActionError("");
    setActionMessage("");
    try {
      const result = await doctorService.startConsultation(selectedId);
      applyDetails(result, "Consultation record started. This does not start a live audio/video call.");
    } catch (requestError) {
      setActionError(
        requestError.response?.data?.error?.message ||
          "The consultation record could not be started.",
      );
    } finally {
      setBusyAction("");
    }
  }

  async function saveClinicalNotes(event) {
    event.preventDefault();
    setBusyAction("notes");
    setActionError("");
    setActionMessage("");
    try {
      const result = await doctorService.updateClinicalNotes(selectedId, clinicalNotes);
      applyDetails(result, "Visit notes saved.");
    } catch (requestError) {
      setActionError(
        requestError.response?.data?.error?.message ||
          "The visit notes could not be saved.",
      );
    } finally {
      setBusyAction("");
    }
  }

  async function issuePrescription(event) {
    event.preventDefault();
    setBusyAction("prescription");
    setActionError("");
    setActionMessage("");
    try {
      const {
        medication,
        dosage,
        route,
        frequency,
        duration,
        instructions,
        notes,
      } = prescription;
      const result = await doctorService.createPrescription(selectedId, {
        items: [{ medication, dosage, route, frequency, duration, instructions }],
        notes,
      });
      applyDetails(result, "Prescription added to the consultation record.");
      setPrescription({
        medication: "",
        dosage: "",
        route: "",
        frequency: "",
        duration: "",
        instructions: "",
        notes: "",
      });
    } catch (requestError) {
      setActionError(
        requestError.response?.data?.error?.message ||
          "The prescription could not be saved.",
      );
    } finally {
      setBusyAction("");
    }
  }

  async function completeConsultation() {
    if (!window.confirm("Complete this consultation and release the appointment slot?")) return;
    setBusyAction("complete");
    setActionError("");
    setActionMessage("");
    try {
      const result = await doctorService.completeConsultation(selectedId);
      applyDetails(result, "Consultation completed and appointment marked complete.");
    } catch (requestError) {
      setActionError(
        requestError.response?.data?.error?.message ||
          "The consultation could not be completed.",
      );
    } finally {
      setBusyAction("");
    }
  }

  const consultationStatus = details?.consultation?.status;
  const isActive = consultationStatus === "in_progress";

  return (
    <div className="portal-page">
      <PageIntro
        eyebrow="Doctor workspace"
        title="Consultation records"
        description="Open a confirmed appointment to manage the clinical record, add prescriptions, or mark the visit complete."
      />
      <div className="demo-mode-card" role="status">
        <span className="demo-mode-indicator" />
        <div>
          <strong>Demo mode — no live call</strong>
          <p>
            This workflow stores consultation records only. WebRTC signaling, audio/video
            permissions, and peer-to-peer connections have not been implemented or tested.
          </p>
        </div>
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
      {actionMessage && <div className="doctor-action-success" role="status">{actionMessage}</div>}
      {loading ? (
        <div className="patient-loading" role="status">Loading consultation appointments…</div>
      ) : appointments.length ? (
        <div className="consultation-layout">
          <section className="consultation-list" aria-label="Consultation appointments">
            {appointments.map((appointment) => (
              <button
                className={`consultation-list-item${selectedId === appointment.id ? " is-selected" : ""}`}
                key={appointment.id}
                type="button"
                onClick={() => {
                  setSelectedId(appointment.id);
                  setActionError("");
                  setActionMessage("");
                }}
              >
                <span className="consultation-list-title">{appointment.patientName || "Patient"}</span>
                <span><FiCalendar aria-hidden="true" /> {formatAppointment(appointment.startAt, appointment.timeZone)}</span>
                <span className={`appointment-status status-${appointment.consultation?.status || appointment.appointmentStatus}`}>
                  {appointment.consultation?.status?.replace("_", " ") || "not started"}
                </span>
              </button>
            ))}
          </section>

          <section className="consultation-record">
            {detailsError && <div className="auth-error" role="alert">{detailsError}</div>}
            {detailsLoading ? (
              <div className="patient-loading" role="status">Loading consultation record…</div>
            ) : details ? (
              <>
                <div className="consultation-record-heading">
                  <div>
                    <p className="eyebrow">Appointment {details.appointment.appointmentCode}</p>
                    <h2>{details.appointment.patient?.name || "Patient"}</h2>
                  </div>
                  <span className={`appointment-status status-${consultationStatus || details.appointment.status}`}>
                    {consultationStatus?.replace("_", " ") || details.appointment.status}
                  </span>
                </div>
                <p className="consultation-record-meta">
                  <FiClock aria-hidden="true" />
                  {formatAppointment(details.appointment.startAt, details.appointment.timeZone)}
                  {" · "}{details.appointment.timeZone}
                </p>
                {!details.consultation && details.appointment.status === "confirmed" && (
                  <button
                    className="btn btn-primary-custom"
                    type="button"
                    disabled={Boolean(busyAction)}
                    onClick={startConsultation}
                  >
                    <FiCalendar aria-hidden="true" />
                    {busyAction === "start" ? "Starting record…" : "Start consultation record"}
                  </button>
                )}
                {isActive && (
                  <>
                    <section className="consultation-record-section">
                      <h3>Visit notes</h3>
                      <form className="consultation-form" onSubmit={saveClinicalNotes}>
                        <label className="form-field">
                          <span className="booking-field-label">Clinical notes</span>
                          <textarea
                            className="form-control"
                            rows="5"
                            maxLength="10000"
                            value={clinicalNotes}
                            onChange={(event) => setClinicalNotes(event.target.value)}
                          />
                        </label>
                        <button className="btn btn-primary-custom" type="submit" disabled={Boolean(busyAction)}>
                          {busyAction === "notes" ? "Saving…" : "Save notes"}
                        </button>
                      </form>
                    </section>
                    <section className="consultation-record-section">
                      <h3>Add prescription</h3>
                      <form className="consultation-form" onSubmit={issuePrescription}>
                        <div className="consultation-form-grid">
                          <label className="form-field">
                            <span className="booking-field-label">Medication</span>
                            <input className="form-control" required maxLength="200" value={prescription.medication} onChange={(event) => setPrescription({ ...prescription, medication: event.target.value })} />
                          </label>
                          <label className="form-field">
                            <span className="booking-field-label">Dosage</span>
                            <input className="form-control" required maxLength="120" value={prescription.dosage} onChange={(event) => setPrescription({ ...prescription, dosage: event.target.value })} />
                          </label>
                          <label className="form-field">
                            <span className="booking-field-label">Route (optional)</span>
                            <input className="form-control" maxLength="80" value={prescription.route} onChange={(event) => setPrescription({ ...prescription, route: event.target.value })} />
                          </label>
                          <label className="form-field">
                            <span className="booking-field-label">Frequency</span>
                            <input className="form-control" required maxLength="200" value={prescription.frequency} onChange={(event) => setPrescription({ ...prescription, frequency: event.target.value })} />
                          </label>
                          <label className="form-field">
                            <span className="booking-field-label">Duration (optional)</span>
                            <input className="form-control" maxLength="120" value={prescription.duration} onChange={(event) => setPrescription({ ...prescription, duration: event.target.value })} />
                          </label>
                          <label className="form-field">
                            <span className="booking-field-label">Instructions (optional)</span>
                            <input className="form-control" maxLength="1000" value={prescription.instructions} onChange={(event) => setPrescription({ ...prescription, instructions: event.target.value })} />
                          </label>
                        </div>
                        <label className="form-field">
                          <span className="booking-field-label">Prescription notes (optional)</span>
                          <textarea className="form-control" rows="2" maxLength="2000" value={prescription.notes} onChange={(event) => setPrescription({ ...prescription, notes: event.target.value })} />
                        </label>
                        <button className="btn btn-outline-primary" type="submit" disabled={Boolean(busyAction)}>
                          {busyAction === "prescription" ? "Saving…" : "Add prescription"}
                        </button>
                      </form>
                    </section>
                    <button className="btn btn-success" type="button" disabled={Boolean(busyAction)} onClick={completeConsultation}>
                      <FiCheckCircle aria-hidden="true" />
                      {busyAction === "complete" ? "Completing…" : "Complete consultation"}
                    </button>
                  </>
                )}
                {consultationStatus === "completed" && details.consultation?.clinicalNotes && (
                  <section className="consultation-record-section">
                    <h3>Clinical notes</h3>
                    <p className="consultation-notes">{details.consultation.clinicalNotes}</p>
                  </section>
                )}
                {details.prescriptions.length > 0 && (
                  <section className="consultation-record-section">
                    <h3>Issued prescriptions</h3>
                    {details.prescriptions.map((item) => (
                      <article className="prescription-card" key={item.id}>
                        <ul>
                          {item.items.map((medicine, index) => (
                            <li key={`${medicine.medication}-${index}`}>
                              <strong>{medicine.medication}</strong>
                              <span>{[medicine.dosage, medicine.route, medicine.frequency, medicine.duration].filter(Boolean).join(" · ")}</span>
                              {medicine.instructions && <small>{medicine.instructions}</small>}
                            </li>
                          ))}
                        </ul>
                        {item.notes && <p>{item.notes}</p>}
                      </article>
                    ))}
                  </section>
                )}
              </>
            ) : (
              <div className="patient-empty-state">
                <h3>No consultation selected</h3>
                <p>Select a confirmed appointment to open its consultation record.</p>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="patient-empty-state">
          <span className="patient-empty-icon"><FiCalendar aria-hidden="true" /></span>
          <h3>No confirmed consultation appointments</h3>
          <p>Once an appointment is confirmed, it will be available for a consultation record.</p>
        </div>
      )}
    </div>
  );
}

export default DoctorConsultationPage;
