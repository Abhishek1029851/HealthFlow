import { FiArrowUpRight, FiMapPin, FiStar } from "react-icons/fi";
import { Link } from "react-router-dom";
import { formatConsultationFee } from "../utils/doctor-view.js";

function DoctorCard({ doctor }) {
  const rating =
    typeof doctor.rating === "number" ? doctor.rating.toFixed(1) : "New";

  return (
    <article className="doctor-card">
      <div className="doctor-card-top">
        <div className={`doctor-avatar avatar-${doctor.color}`} aria-hidden="true">
          {doctor.initials}
        </div>
        <span className="availability-pill profile-approved">
          <span className="availability-dot" />
          Approved profile
        </span>
      </div>
      <div className="doctor-card-body">
        <p className="eyebrow mb-2">{doctor.specialty}</p>
        <h3>{doctor.name}</h3>
        <p className="doctor-credentials">{doctor.credentials} · {doctor.experience} years experience</p>
        <div className="doctor-card-meta">
          <span><FiStar className="star-icon" aria-hidden="true" /> {rating} <span className="muted">({doctor.reviewCount} reviews)</span></span>
          <span><FiMapPin aria-hidden="true" /> {doctor.location}</span>
        </div>
        <div className="doctor-card-bottom">
          <span className="doctor-fee"><strong>{formatConsultationFee(doctor.consultationFeeCents, doctor.currency)}</strong> / visit</span>
          <Link
            className="icon-link"
            to={`/doctors/${doctor.id}`}
            aria-label={`View ${doctor.name}'s profile`}
          >
            <FiArrowUpRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export default DoctorCard;
