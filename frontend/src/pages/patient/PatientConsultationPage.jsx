import { useEffect, useMemo, useState } from "react";
import { FiCalendar, FiClock } from "react-icons/fi";
import PageIntro from "../../components/PageIntro.jsx";
import { patientService } from "../../services/patient.service.js";

function formatAppointment(value, timeZone) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(value));
}

function PatientConsultationPage({ historyOnly = false }) {
  const [appointments, setAppointments] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [error, setError] = useState("");
  const [detailsError, setDetailsError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    patientService
      .getConsultations()
      .then((result) => {
        if (!active) return;
        setAppointments(result);
        const visible = result.filter((appointment) =>
          historyOnly
            ? appointment.appointmentStatus === "completed"
            : appointment.appointmentStatus === "confirmed",
        );
        setSelectedId((current) =>
          visible.some((appointment) => appointment.id === current)
            ? current
            : visible[0]?.id || "",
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
  }, [historyOnly, reloadKey]);

  useEffect(() => {
    if (!selectedId) {
      setDetails(null);
      return undefined;
    }
    let active = true;
    setDetailsLoading(true);
    setDetailsError("");
    patientService
      .getConsultation(selectedId)
      .then((result) => {
        if (active) setDetails(result);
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

  const visibleAppointments = useMemo(
    () =>
      appointments.filter((appointment) =>
        historyOnly
          ? appointment.appointmentStatus === "completed"
          : appointment.appointmentStatus === "confirmed",
      ),
    [appointments, historyOnly],
  );
  const selectedSummary = visibleAppointments.find((item) => item.id === selectedId);

  return (
    <div className="portal-page">
      <PageIntro
        eyebrow={historyOnly ? "Your care history" : "Online consultation"}
        title={historyOnly ? "Consultation history" : "Your consultation space"}
        description={
          historyOnly
            ? "Review completed appointments and the records shared with you."
            : "View confirmed appointments and the consultation record when your doctor starts it."
        }
      />
      <div className="demo-mode-card" role="status">
        <span className="demo-mode-indicator" />
        <div>
          <strong>Demo mode — no live call</strong>
          <p>
            This page supports appointment records only. WebRTC signaling, audio/video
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
      {loading ? (
        <div className="patient-loading" role="status">Loading your consultation appointments…</div>
      ) : visibleAppointments.length ? (
        <div className="consultation-layout">
          <section className="consultation-list" aria-label="Consultation appointments">
            {visibleAppointments.map((appointment) => (
              <button
                className={`consultation-list-item${selectedId === appointment.id ? " is-selected" : ""}`}
                key={appointment.id}
                type="button"
                onClick={() => setSelectedId(appointment.id)}
              >
                <span className="consultation-list-title">
                  {appointment.doctorName || "Your doctor"}
                </span>
                <span><FiCalendar aria-hidden="true" /> {formatAppointment(appointment.startAt, appointment.timeZone)}</span>
                <span className={`appointment-status status-${appointment.consultation?.status || appointment.appointmentStatus}`}>
                  {appointment.consultation?.status?.replace("_", " ") || "awaiting doctor"}
                </span>
              </button>
            ))}
          </section>

          <section className="consultation-record" aria-live="polite">
            {detailsError && <div className="auth-error" role="alert">{detailsError}</div>}
            {detailsLoading ? (
              <div className="patient-loading" role="status">Loading consultation record…</div>
            ) : details ? (
              <>
                <div className="consultation-record-heading">
                  <div>
                    <p className="eyebrow">Appointment {details.appointment.appointmentCode}</p>
                    <h2>{details.appointment.doctor?.name || "Your doctor"}</h2>
                  </div>
                  <span className={`appointment-status status-${details.consultation?.status || details.appointment.status}`}>
                    {details.consultation?.status?.replace("_", " ") || details.appointment.status}
                  </span>
                </div>
                <p className="consultation-record-meta">
                  <FiClock aria-hidden="true" />
                  {formatAppointment(details.appointment.startAt, details.appointment.timeZone)}
                  {" · "}{details.appointment.timeZone}
                </p>
                {!details.consultation ? (
                  <div className="consultation-inline-notice" role="status">
                    Your appointment is confirmed. Your doctor has not started the consultation record yet.
                  </div>
                ) : details.consultation.status === "in_progress" ? (
                  <div className="consultation-inline-notice" role="status">
                    Your doctor has opened the consultation record. No audio or video connection is available in this demo.
                  </div>
                ) : null}
                {details.consultation?.status === "completed" && details.consultation.clinicalNotes && (
                  <section className="consultation-record-section">
                    <h3>Visit notes</h3>
                    <p className="consultation-notes">{details.consultation.clinicalNotes}</p>
                  </section>
                )}
                {details.prescriptions.length > 0 && (
                  <section className="consultation-record-section">
                    <h3>Prescriptions</h3>
                    {details.prescriptions.map((prescription) => (
                      <article className="prescription-card" key={prescription.id}>
                        <ul>
                          {prescription.items.map((item, index) => (
                            <li key={`${item.medication}-${index}`}>
                              <strong>{item.medication}</strong>
                              <span>{[item.dosage, item.route, item.frequency, item.duration].filter(Boolean).join(" · ")}</span>
                              {item.instructions && <small>{item.instructions}</small>}
                            </li>
                          ))}
                        </ul>
                        {prescription.notes && <p>{prescription.notes}</p>}
                      </article>
                    ))}
                  </section>
                )}
              </>
            ) : (
              <div className="patient-empty-state">
                <h3>{historyOnly ? "No completed consultations yet" : "No consultation selected"}</h3>
                <p>
                  {historyOnly
                    ? "Completed consultations and any records shared by your doctor will appear here."
                    : "Choose a confirmed appointment to view its consultation status."}
                </p>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="patient-empty-state">
          <span className="patient-empty-icon"><FiCalendar aria-hidden="true" /></span>
          <h3>{historyOnly ? "No completed consultations yet" : "No confirmed appointments"}</h3>
          <p>
            {historyOnly
              ? "Completed consultation records will appear here."
              : "Once a doctor confirms an appointment, its consultation status will appear here."}
          </p>
        </div>
      )}
      {selectedSummary && !details && !detailsLoading && (
        <button className="inline-retry" type="button" onClick={() => setReloadKey((key) => key + 1)}>
          Reload selected appointment
        </button>
      )}
    </div>
  );
}

export default PatientConsultationPage;
