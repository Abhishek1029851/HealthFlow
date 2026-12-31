import { useEffect, useState } from "react";
import {
  FiArrowLeft,
  FiCalendar,
  FiClock,
  FiMapPin,
  FiStar,
  FiVideo,
} from "react-icons/fi";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { doctorService } from "../../services/doctor.service.js";
import {
  formatConsultationFee,
  toDoctorCard,
} from "../../utils/doctor-view.js";

const weekdays = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function DoctorDetailsPage() {
  const { doctorId } = useParams();
  const { user } = useAuth();
  const [doctor, setDoctor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    doctorService
      .getPublicProfile(doctorId)
      .then((profile) => {
        if (active) setDoctor(profile);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.status === 404
              ? "This approved provider profile is not available."
              : "Provider profile could not be loaded. Please try again.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [doctorId]);

  if (loading) {
    return (
      <section className="section-space">
        <div className="container" role="status">Loading provider profile…</div>
      </section>
    );
  }

  if (error || !doctor) {
    return (
      <section className="section-space">
        <div className="container empty-state">
          <h1>Provider profile unavailable</h1>
          <p>{error || "This approved provider profile is not available."}</p>
          <Link className="text-link" to="/doctors">
            <FiArrowLeft aria-hidden="true" /> Back to providers
          </Link>
        </div>
      </section>
    );
  }

  const card = toDoctorCard(doctor);
  const rating =
    typeof doctor.averageRating === "number"
      ? doctor.averageRating.toFixed(1)
      : "No reviews yet";
  const availability = doctor.availability || [];
  const daysWithHours = availability.filter((day) =>
    day.slots.some((slot) => slot.isAvailable),
  ).length;

  return (
    <section className="profile-section section-space">
      <div className="container">
        <Link className="back-link" to="/doctors">
          <FiArrowLeft aria-hidden="true" /> All providers
        </Link>
        <div className="profile-layout">
          <article className="profile-main-card">
            <div className="profile-cover" />
            <div className="profile-content">
              <div className="profile-heading">
                <div
                  className={`doctor-avatar doctor-avatar-large avatar-${card.color}`}
                  aria-hidden="true"
                >
                  {card.initials}
                </div>
                <div>
                  <p className="eyebrow">{card.specialty}</p>
                  <h1>{card.name}</h1>
                  <p className="doctor-credentials">
                    {card.credentials} · {doctor.yearsExperience} years
                    experience
                  </p>
                </div>
              </div>
              <div className="profile-facts">
                <span>
                  <FiStar className="star-icon" aria-hidden="true" />
                  {rating}
                  <span className="muted">
                    ({doctor.reviewCount}{" "}
                    {doctor.reviewCount === 1 ? "review" : "reviews"})
                  </span>
                </span>
                <span>
                  <FiMapPin aria-hidden="true" /> {card.location}
                </span>
              </div>
              <div className="profile-divider" />
              <h2>About</h2>
              <p className="profile-about">
                {doctor.bio || "This provider has not added a bio yet."}
              </p>
              <h2>Weekly schedule</h2>
              <p className="schedule-timezone">
                Recurring hours shown in {doctor.timeZone} (doctor local time).
                These are not live appointment slots.
              </p>
              {availability.length ? (
                <ul className="availability-list">
                  {availability.map((schedule) => (
                    <li key={schedule.weekday}>
                      <strong>{weekdays[schedule.weekday]}</strong>
                      <span>
                        {schedule.slots.length
                          ? schedule.slots
                              .filter((slot) => slot.isAvailable)
                              .map(
                                (slot) =>
                                  `${slot.startTime}–${slot.endTime} (${slot.slotDurationMinutes} min)`,
                              )
                              .join(", ") || "No hours published"
                          : "No hours published"}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="profile-about">No weekly schedule is published yet.</p>
              )}
              <h2>Online consultation</h2>
              <div className="care-option">
                <span className="care-option-icon">
                  <FiVideo aria-hidden="true" />
                </span>
                <span>
                  <strong>Video consultation</strong>
                  <small>
                    Online calling is not connected yet; no live video call is
                    available.
                  </small>
                </span>
              </div>
              <h2>Patient reviews</h2>
              {doctor.reviews?.length ? (
                <ul className="doctor-reviews">
                  {doctor.reviews.map((review, index) => (
                    <li key={`${review.createdAt}-${index}`}>
                      <span className="review-rating">
                        <FiStar className="star-icon" aria-hidden="true" />
                        {review.rating} / 5
                      </span>
                      {review.comment && <p>{review.comment}</p>}
                      <time dateTime={review.createdAt}>
                        {new Intl.DateTimeFormat(undefined, {
                          dateStyle: "medium",
                        }).format(new Date(review.createdAt))}
                      </time>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="profile-about">No published reviews yet.</p>
              )}
            </div>
          </article>
          <aside className="booking-card">
            <p className="eyebrow">Consultation fee</p>
            <p className="booking-price">
              <strong>
                {formatConsultationFee(
                  doctor.consultationFeeCents,
                  doctor.currency,
                )}
              </strong>{" "}
              <span>/ visit</span>
            </p>
            <div className="next-availability">
              <FiCalendar aria-hidden="true" />
              <span>
                <small>Weekly schedule</small>
                <strong>
                  {daysWithHours ? `${daysWithHours} days listed` : "Not published"}
                </strong>
              </span>
            </div>
            {user?.role === "patient" ? (
              <Link
                className="btn btn-primary-custom w-100"
                to={`/patient/book?doctorId=${doctor.id}`}
              >
                <FiClock aria-hidden="true" /> Choose a time
              </Link>
            ) : user ? (
              <button className="btn btn-primary-custom w-100" type="button" disabled>
                Patient account required
              </button>
            ) : (
              <Link
                className="btn btn-primary-custom w-100"
                to="/login"
                state={{
                  from: {
                    pathname: "/patient/book",
                    search: `?doctorId=${doctor.id}`,
                  },
                }}
              >
                <FiClock aria-hidden="true" /> Sign in to book
              </Link>
            )}
            <p className="booking-note">
              Available times update from the schedule and existing bookings.
              Appointment requests remain pending until confirmed.
            </p>
          </aside>
        </div>
      </div>
    </section>
  );
}

export default DoctorDetailsPage;
