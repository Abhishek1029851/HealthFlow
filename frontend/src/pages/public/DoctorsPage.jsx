import { useEffect, useState } from "react";
import { FiMapPin, FiSearch, FiSliders } from "react-icons/fi";
import { useSearchParams } from "react-router-dom";
import DoctorCard from "../../components/DoctorCard.jsx";
import PageIntro from "../../components/PageIntro.jsx";
import { doctorService } from "../../services/doctor.service.js";
import { toDoctorCard } from "../../utils/doctor-view.js";

function DoctorsPage() {
  const [searchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [location, setLocation] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [specializations, setSpecializations] = useState([]);
  const [specializationError, setSpecializationError] = useState("");
  const [directory, setDirectory] = useState({
    doctors: [],
    pagination: { page: 1, limit: 9, total: 0, pages: 0 },
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    doctorService
      .getSpecializations()
      .then((items) => {
        if (active) setSpecializations(items);
      })
      .catch(() => {
        if (active) {
          setSpecializationError(
            "Specializations could not be loaded. Please try again later.",
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError("");
      try {
        const filters = { page, limit: 9 };
        if (query.trim()) filters.q = query.trim();
        if (location.trim()) filters.location = location.trim();
        if (specialization) filters.specialization = specialization;
        const result = await doctorService.listDoctors(filters);
        if (active) setDirectory(result);
      } catch {
        if (active) {
          setError("Provider listings could not be loaded. Please try again later.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [location, page, query, specialization]);

  function updateFilter(setter) {
    return (event) => {
      setter(event.target.value);
      setPage(1);
    };
  }

  return (
    <section className="directory-section section-space">
      <div className="container">
        <PageIntro
          eyebrow="Find your care"
          title="Meet a provider who gets you."
          description="Search approved provider profiles by name, specialty, or location. Compare qualifications, consultation fees, ratings, and weekly schedules."
        />
        <div className="directory-toolbar">
          <label className="directory-search">
            <FiSearch aria-hidden="true" />
            <span className="visually-hidden">Search provider or specialty</span>
            <input
              value={query}
              onChange={updateFilter(setQuery)}
              placeholder="Name or specialty"
            />
          </label>
          <label className="specialty-select">
            <FiSliders aria-hidden="true" />
            <span className="visually-hidden">Filter by specialty</span>
            <select
              value={specialization}
              onChange={updateFilter(setSpecialization)}
            >
              <option value="">All specialties</option>
              {specializations.map((option) => (
                <option key={option.id || option._id} value={option.slug}>
                  {option.name}
                </option>
              ))}
            </select>
          </label>
          <label className="directory-search location-search">
            <FiMapPin aria-hidden="true" />
            <span className="visually-hidden">Filter by location</span>
            <input
              value={location}
              onChange={updateFilter(setLocation)}
              placeholder="City, region, or country"
            />
          </label>
        </div>
        {specializationError && (
          <p className="directory-message" role="alert">
            {specializationError}
          </p>
        )}
        <div className="directory-results-heading">
          <h2>
            {directory.pagination.total} approved{" "}
            {directory.pagination.total === 1 ? "provider" : "providers"}
          </h2>
        </div>
        {error ? (
          <div className="alert alert-danger" role="alert">
            {error}
          </div>
        ) : loading ? (
          <p role="status">Searching approved provider profiles…</p>
        ) : directory.doctors.length ? (
          <div className="doctor-grid">
            {directory.doctors.map((doctor) => {
              const card = toDoctorCard(doctor);
              return <DoctorCard doctor={card} key={card.id} />;
            })}
          </div>
        ) : (
          <div className="empty-state">
            <span className="empty-state-icon">
              <FiSearch aria-hidden="true" />
            </span>
            <h3>No matching approved providers</h3>
            <p>
              Try different filters, or check back when more provider profiles
              are approved.
            </p>
          </div>
        )}
        {!error && directory.pagination.pages > 1 && (
          <nav className="directory-pagination" aria-label="Provider directory pages">
            <button
              className="btn btn-outline-secondary"
              type="button"
              disabled={loading || page <= 1}
              onClick={() => setPage((current) => current - 1)}
            >
              Previous
            </button>
            <span aria-live="polite">
              Page {page} of {directory.pagination.pages}
            </span>
            <button
              className="btn btn-outline-secondary"
              type="button"
              disabled={loading || page >= directory.pagination.pages}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </button>
          </nav>
        )}
      </div>
    </section>
  );
}

export default DoctorsPage;
