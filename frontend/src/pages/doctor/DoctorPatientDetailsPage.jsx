import { useEffect, useState } from "react";
import { FiArrowLeft, FiCalendar, FiPhone } from "react-icons/fi";
import { Link, useParams } from "react-router-dom";
import PageIntro from "../../components/PageIntro.jsx";
import { doctorService } from "../../services/doctor.service.js";

function formatAppointment(value, timeZone) {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "full",
    timeStyle: "short",
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(value));
}

function DoctorPatientDetailsPage() {
  const { appointmentId } = useParams();
  const [details, setDetails] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    doctorService
      .getAppointmentPatient(appointmentId)
      .then((result) => {
        if (active) setDetails(result);
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(
            error.response?.data?.error?.message || "We couldn’t load those patient details.",
          );
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appointmentId]);

  return (
    <div className="portal-page">
      <Link className="back-link" to="/doctor/appointments">
        <FiArrowLeft aria-hidden="true" /> Back to appointments
      </Link>
      <PageIntro
        eyebrow="Appointment-linked record"
        title="Patient details"
        description="Only the doctor assigned to this appointment can view these contact details."
      />
      {isLoading ? (
        <div className="patient-loading" role="status">Loading patient details…</div>
      ) : errorMessage ? (
        <div className="auth-error" role="alert">{errorMessage}</div>
      ) : details && (
        <section className="doctor-patient-detail-card">
          <p className="eyebrow">Patient</p>
          <h2>{details.patient.firstName} {details.patient.lastName}</h2>
          <div className="doctor-patient-fact">
            <FiCalendar aria-hidden="true" />
            <span>{formatAppointment(details.appointment.startAt, details.appointment.timeZone)}</span>
          </div>
          <div className="doctor-patient-fact">
            <FiPhone aria-hidden="true" />
            <span>{details.patient.phoneNumber || "No phone number provided"}</span>
          </div>
          <p className="doctor-patient-note">
            Consultation notes and prescriptions are not part of this appointment summary.
          </p>
        </section>
      )}
    </div>
  );
}

export default DoctorPatientDetailsPage;
