import { useEffect, useState } from "react";
import { FiCheck, FiClock, FiMapPin, FiSearch } from "react-icons/fi";
import { Link, useSearchParams } from "react-router-dom";
import PageIntro from "../../components/PageIntro.jsx";
import { doctorService } from "../../services/doctor.service.js";
import { patientService } from "../../services/patient.service.js";
import {
  formatConsultationFee,
  toDoctorCard,
} from "../../utils/doctor-view.js";

function localDateInZone(value, timeZone) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  })
    .formatToParts(new Date(value))
    .filter((part) => part.type !== "literal");
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function todayForDateInput() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function requestMessage(error, fallback) {
  return error.response?.data?.error?.message || fallback;
}

function BookAppointmentPage() {
  const [searchParams] = useSearchParams();
  const requestedDoctorId = searchParams.get("doctorId");
  const rescheduleId = searchParams.get("reschedule");
  const [doctorQuery, setDoctorQuery] = useState("");
  const [doctorResults, setDoctorResults] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [date, setDate] = useState("");
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [reason, setReason] = useState("");
  const [searchingDoctors, setSearchingDoctors] = useState(false);
  const [loadingSelection, setLoadingSelection] = useState(Boolean(requestedDoctorId || rescheduleId));
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    let active = true;
    if (!requestedDoctorId && !rescheduleId) {
      setLoadingSelection(false);
      return () => {
        active = false;
      };
    }

    async function loadSelection() {
      setLoadingSelection(true);
      setErrorMessage("");
      try {
        if (rescheduleId) {
          const appointment = await patientService.getAppointment(rescheduleId);
          if (!["pending", "confirmed"].includes(appointment.status) || new Date(appointment.startAt) <= new Date()) {
            throw new Error("This appointment can no longer be rescheduled.");
          }
          if (!appointment.doctor?.id) {
            throw new Error("The provider profile is no longer available.");
          }
          const profile = await doctorService.getPublicProfile(appointment.doctor.id);
          if (!active) return;
          setRescheduleTarget(appointment);
          setDate(localDateInZone(appointment.startAt, appointment.timeZone));
          setDoctorQuery(`Dr. ${appointment.doctor.name}`);
          setSelectedDoctor(profile);
        } else {
          const profile = await doctorService.getPublicProfile(requestedDoctorId);
          if (!active) return;
          setDoctorQuery(`Dr. ${profile.firstName} ${profile.lastName}`);
          setSelectedDoctor(profile);
        }
      } catch (error) {
        if (active) {
          setErrorMessage(
            error.response?.data?.error?.message ||
              error.message ||
              "The provider could not be loaded.",
          );
        }
      } finally {
        if (active) setLoadingSelection(false);
      }
    }

    void loadSelection();
    return () => {
      active = false;
    };
  }, [requestedDoctorId, rescheduleId]);

  useEffect(() => {
    const trimmedQuery = doctorQuery.trim();
    if (selectedDoctor || rescheduleTarget || trimmedQuery.length < 2) {
      setDoctorResults([]);
      setSearchingDoctors(false);
      return undefined;
    }

    let active = true;
    const timer = window.setTimeout(async () => {
      setSearchingDoctors(true);
      try {
        const result = await doctorService.listDoctors({ q: trimmedQuery, limit: 8 });
        if (active) setDoctorResults(result.doctors);
      } catch {
        if (active) setErrorMessage("Provider search could not be loaded. Please try again.");
      } finally {
        if (active) setSearchingDoctors(false);
      }
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [doctorQuery, rescheduleTarget, selectedDoctor]);

  useEffect(() => {
    if (!selectedDoctor || !date) {
      setSlots([]);
      setSelectedSlot(null);
      return undefined;
    }

    let active = true;
    setLoadingSlots(true);
    setSlots([]);
    setSelectedSlot(null);
    setErrorMessage("");
    patientService
      .getBookingAvailability(selectedDoctor.id, date)
      .then((availability) => {
        if (active) setSlots(availability.slots);
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(
            requestMessage(error, "Available times could not be loaded. Please try again."),
          );
        }
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });

    return () => {
      active = false;
    };
  }, [date, selectedDoctor]);

  async function chooseDoctor(summary) {
    setLoadingSelection(true);
    setErrorMessage("");
    try {
      const profile = await doctorService.getPublicProfile(summary.id || summary._id);
      setDoctorQuery(`Dr. ${profile.firstName} ${profile.lastName}`);
      setSelectedDoctor(profile);
    } catch (error) {
      setErrorMessage(
        requestMessage(error, "This provider profile could not be loaded."),
      );
    } finally {
      setLoadingSelection(false);
    }
  }

  function changeDoctor() {
    setSelectedDoctor(null);
    setDoctorQuery("");
    setDate("");
    setSlots([]);
    setSelectedSlot(null);
    setSuccess(null);
  }

  async function submitAppointment(event) {
    event.preventDefault();
    if (!selectedDoctor || !selectedSlot) return;

    setSubmitting(true);
    setErrorMessage("");
    setSuccess(null);
    try {
      const appointment = rescheduleTarget
        ? await patientService.rescheduleAppointment(rescheduleTarget.id, {
            date,
            startTime: selectedSlot.startTime,
          })
        : await patientService.createAppointment({
            doctorId: selectedDoctor.id,
            date,
            startTime: selectedSlot.startTime,
            reason,
          });
      setSuccess(appointment);
      setSlots((available) =>
        available.filter((slot) => slot.startTime !== selectedSlot.startTime),
      );
      setSelectedSlot(null);
    } catch (error) {
      setErrorMessage(
        requestMessage(error, "Your appointment could not be saved. Please try again."),
      );
    } finally {
      setSubmitting(false);
    }
  }

  const selectedCard = selectedDoctor ? toDoctorCard(selectedDoctor) : null;

  return (
    <div className="portal-page">
      <PageIntro
        eyebrow={rescheduleTarget ? "Change your appointment" : "Appointment booking"}
        title={rescheduleTarget ? "Choose a new time." : "Find a time that works."}
        description="Select an approved provider and an open time from their schedule. Times are shown in the provider’s local time zone."
      />
      {errorMessage && <div className="auth-error" role="alert">{errorMessage}</div>}
      {success && (
        <div className="booking-success" role="status">
          <FiCheck aria-hidden="true" />
          <div>
            <strong>
              {rescheduleTarget ? "Appointment rescheduled." : "Appointment request sent."}
            </strong>
            <p>
              Confirmation code: <b>{success.appointmentCode}</b>. Your current
              status is {success.status}.
            </p>
            <Link to="/patient/appointments">View my appointments</Link>
          </div>
        </div>
      )}
      <form className="booking-form-card" onSubmit={submitAppointment}>
        <div className="form-field">
          <label htmlFor="booking-doctor">Provider</label>
          <div className="booking-doctor-search">
            <FiSearch aria-hidden="true" />
            <input
              id="booking-doctor"
              type="search"
              value={doctorQuery}
              onChange={(event) => {
                setDoctorQuery(event.target.value);
                setSelectedDoctor(null);
                setDate("");
                setSlots([]);
                setSelectedSlot(null);
                setSuccess(null);
                setErrorMessage("");
              }}
              placeholder="Search by name, specialty, or location"
              autoComplete="off"
              disabled={Boolean(rescheduleTarget)}
            />
            {selectedDoctor && !rescheduleTarget && (
              <button type="button" className="inline-retry" onClick={changeDoctor}>
                Change
              </button>
            )}
          </div>
          {searchingDoctors && <p className="booking-help" role="status">Searching providers…</p>}
          {!searchingDoctors &&
            doctorQuery.trim().length >= 2 &&
            !selectedDoctor &&
            !doctorResults.length &&
            !errorMessage && (
              <p className="booking-help">No approved providers match this search.</p>
            )}
          {doctorResults.length > 0 && !selectedDoctor && (
            <ul className="booking-provider-results">
              {doctorResults.map((doctor) => {
                const card = toDoctorCard(doctor);
                return (
                  <li key={card.id}>
                    <button
                      type="button"
                      disabled={loadingSelection}
                      onClick={() => chooseDoctor(card)}
                    >
                      <span>
                        <strong>{card.name}</strong>
                        <small>{card.specialty} · {card.location}</small>
                      </span>
                      <span>{formatConsultationFee(card.consultationFeeCents, card.currency)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {selectedCard && (
            <div className="booking-selected-provider">
              <strong>{selectedCard.name}</strong>
              <span>{selectedCard.specialty}</span>
              <span><FiMapPin aria-hidden="true" /> {selectedCard.location}</span>
            </div>
          )}
        </div>

        <div className="form-field">
          <label htmlFor="booking-date">Appointment date</label>
          <input
            id="booking-date"
            className="form-control"
            type="date"
            min={
              selectedDoctor
                ? localDateInZone(new Date(), selectedDoctor.timeZone)
                : todayForDateInput()
            }
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              setSlots([]);
              setSelectedSlot(null);
              setSuccess(null);
            }}
            disabled={!selectedDoctor || loadingSelection}
            required
          />
          {selectedDoctor && (
            <p className="booking-help">
              Schedule time zone: {selectedDoctor.timeZone}
            </p>
          )}
        </div>

        {selectedDoctor && date && (
          <div className="form-field">
            <span className="booking-field-label">Available times</span>
            {loadingSlots ? (
              <p className="booking-help" role="status">Checking open times…</p>
            ) : slots.length ? (
              <div className="booking-slot-list" role="group" aria-label="Available appointment times">
                {slots.map((slot) => (
                  <button
                    className={`booking-slot${selectedSlot?.startTime === slot.startTime ? " selected" : ""}`}
                    key={slot.startTime}
                    type="button"
                    aria-pressed={selectedSlot?.startTime === slot.startTime}
                    onClick={() => {
                      setSelectedSlot(slot);
                      setSuccess(null);
                    }}
                  >
                    <FiClock aria-hidden="true" />
                    {slot.startTime}–{slot.endTime}
                  </button>
                ))}
              </div>
            ) : (
              <p className="booking-help">No open times are listed for this date.</p>
            )}
          </div>
        )}

        {!rescheduleTarget && (
          <div className="form-field">
            <label htmlFor="booking-reason">Reason for visit (optional)</label>
            <textarea
              id="booking-reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={1000}
              rows={3}
            />
            <p className="booking-help">
              Share only information needed to request this appointment.
            </p>
          </div>
        )}

        {selectedDoctor && (
          <div className="booking-confirmation-row">
            <span>
              Consultation fee{" "}
              <strong>
                {formatConsultationFee(
                  selectedDoctor.consultationFeeCents,
                  selectedDoctor.currency,
                )}
              </strong>
            </span>
            <button
              className="btn btn-primary-custom"
              type="submit"
              disabled={!selectedSlot || submitting || loadingSlots || Boolean(success)}
            >
              {submitting
                ? "Saving…"
                : rescheduleTarget
                  ? "Confirm new time"
                  : "Request appointment"}
            </button>
          </div>
        )}
      </form>
      <div className="booking-policy-note">
        Appointment requests are pending until the provider confirms them.
        There is no payment processing in this phase.
      </div>
    </div>
  );
}

export default BookAppointmentPage;
