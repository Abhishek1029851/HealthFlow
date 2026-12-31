import { useEffect, useState } from "react";
import { FiFileText } from "react-icons/fi";
import { Link } from "react-router-dom";
import PageIntro from "../../components/PageIntro.jsx";
import { doctorService } from "../../services/doctor.service.js";

function DoctorPrescriptionsPage() {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    doctorService
      .getPrescriptions()
      .then((result) => {
        if (active) setPrescriptions(result);
      })
      .catch(() => {
        if (active) setError("Prescriptions could not be loaded. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  return (
    <div className="portal-page">
      <PageIntro
        eyebrow="Doctor workspace"
        title="Prescription records"
        description="Review prescriptions issued from consultation records assigned to your doctor profile."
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
        <div className="patient-loading" role="status">Loading prescriptions…</div>
      ) : prescriptions.length ? (
        <div className="prescription-list">
          {prescriptions.map((prescription) => (
            <article className="prescription-card" key={prescription.id}>
              <div className="prescription-card-heading">
                <span className="prescription-icon"><FiFileText aria-hidden="true" /></span>
                <div>
                  <strong>
                    {prescription.patient
                      ? `${prescription.patient.firstName} ${prescription.patient.lastName}`
                      : "Patient record"}
                  </strong>
                  <span>
                    {prescription.appointmentCode
                      ? `Appointment ${prescription.appointmentCode}`
                      : "Appointment details unavailable"}
                  </span>
                </div>
                <Link
                  className="text-link"
                  to={`/doctor/consultation?appointmentId=${encodeURIComponent(prescription.appointmentId)}`}
                >
                  Open consultation
                </Link>
              </div>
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
        </div>
      ) : (
        <div className="patient-empty-state">
          <span className="patient-empty-icon"><FiFileText aria-hidden="true" /></span>
          <h3>No prescriptions yet</h3>
          <p>Prescriptions created during your consultations will appear here.</p>
        </div>
      )}
    </div>
  );
}

export default DoctorPrescriptionsPage;
