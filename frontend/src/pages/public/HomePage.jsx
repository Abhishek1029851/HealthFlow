import { useEffect, useState } from "react";
import {
  FiArrowRight,
  FiCalendar,
  FiHeart,
  FiSearch,
  FiShield,
  FiVideo,
} from "react-icons/fi";
import { Link, useNavigate } from "react-router-dom";
import DoctorCard from "../../components/DoctorCard.jsx";
import { doctorService } from "../../services/doctor.service.js";
import { toDoctorCard } from "../../utils/doctor-view.js";

const benefits = [
  {
    icon: FiSearch,
    title: "Find your fit",
    description: "Explore care options by specialty, location, and what matters to you.",
  },
  {
    icon: FiCalendar,
    title: "Make time for care",
    description: "See availability clearly and keep appointments organized in one place.",
  },
  {
    icon: FiVideo,
    title: "Connect from anywhere",
    description: "A welcoming online consultation experience is part of the HealthFlow vision.",
  },
];

function HomePage() {
  const [query, setQuery] = useState("");
  const [featuredDoctors, setFeaturedDoctors] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [featuredError, setFeaturedError] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    doctorService
      .listDoctors({ limit: 3 })
      .then((result) => {
        if (active) setFeaturedDoctors(result.doctors);
      })
      .catch(() => {
        if (active) setFeaturedError(true);
      })
      .finally(() => {
        if (active) setFeaturedLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function handleSearch(event) {
    event.preventDefault();
    const search = new URLSearchParams();
    if (query.trim()) search.set("q", query.trim());
    navigate(`/doctors${search.size ? `?${search.toString()}` : ""}`);
  }

  return (
    <>
      <section className="hero-section">
        <div className="container hero-grid">
          <div className="hero-copy">
            <div className="hero-kicker">
              <span className="kicker-icon"><FiHeart aria-hidden="true" /></span>
              Care, on your terms
            </div>
            <h1>Feel better about <span>finding care.</span></h1>
            <p className="hero-description">
              Discover healthcare professionals who listen, understand, and make
              your next step feel a little easier.
            </p>
            <form className="hero-search" onSubmit={handleSearch} role="search">
              <label className="visually-hidden" htmlFor="doctor-search">
                Doctor name or specialty
              </label>
              <FiSearch aria-hidden="true" />
              <input
                id="doctor-search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Doctor name or specialty"
              />
              <button className="btn btn-primary-custom" type="submit">Find care</button>
            </form>
            <p className="hero-note">
              <FiShield aria-hidden="true" /> Browse approved provider profiles
            </p>
            <div className="hero-trust">
              <span>Care starts with a conversation.</span>
            </div>
          </div>
          <div
            className="hero-art"
            role="img"
            aria-label="Illustration of connected care"
          >
            <div className="hero-orbit orbit-one" />
            <div className="hero-orbit orbit-two" />
            <div className="hero-sun" />
            <div className="hero-figure">
              <div className="figure-head" />
              <div className="figure-body" />
              <div className="figure-coat" />
              <div className="figure-stethoscope" />
            </div>
            <div className="floating-card appointment-float">
              <span className="float-icon"><FiCalendar aria-hidden="true" /></span>
              <span><strong>Care, made simpler</strong><small>One step at a time</small></span>
            </div>
            <div className="floating-card welcome-float">
              <span className="welcome-check">✓</span>
              <span><strong>A fresh start</strong><small>Whenever you’re ready</small></span>
            </div>
            <span className="art-spark spark-one">✳</span>
            <span className="art-spark spark-two">✦</span>
          </div>
        </div>
      </section>

      <section className="trust-strip" aria-label="HealthFlow principles">
        <div className="container trust-strip-inner">
          <span><FiShield aria-hidden="true" /> Privacy-minded by design</span>
          <span><FiHeart aria-hidden="true" /> Care centered around you</span>
          <span><FiVideo aria-hidden="true" /> Built for connected care</span>
        </div>
      </section>

      <section className="section-space">
        <div className="container">
          <div className="section-heading-row">
            <div>
              <p className="eyebrow">A better care journey</p>
              <h2 className="section-title">Healthcare, with you in mind.</h2>
            </div>
            <p className="section-intro">
              Your time and peace of mind matter. HealthFlow brings the pieces
              of your care journey closer together.
            </p>
          </div>
          <div className="benefit-grid">
            {benefits.map(({ icon: Icon, title, description }, index) => (
              <article className="benefit-card" key={title}>
                <span className={`benefit-icon benefit-icon-${index + 1}`}>
                  <Icon aria-hidden="true" />
                </span>
                <h3>{title}</h3>
                <p>{description}</p>
                <span className="benefit-number">0{index + 1}</span>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="featured-section section-space">
        <div className="container">
          <div className="section-heading-row">
            <div>
              <p className="eyebrow">Meet your care team</p>
              <h2 className="section-title">Explore approved providers.</h2>
            </div>
            <Link className="text-link" to="/doctors">
              Browse directory <FiArrowRight aria-hidden="true" />
            </Link>
          </div>
          {featuredError ? (
            <p className="directory-message" role="alert">
              Provider listings could not be loaded right now. Please try again
              later.
            </p>
          ) : featuredLoading ? (
            <p className="directory-message" role="status">
              Loading approved providers…
            </p>
          ) : featuredDoctors.length ? (
            <div className="doctor-grid">
              {featuredDoctors.map((doctor) => {
                const card = toDoctorCard(doctor);
                return <DoctorCard doctor={card} key={card.id} />;
              })}
            </div>
          ) : (
            <p className="directory-message">
              No approved provider profiles are available yet. Check back soon.
            </p>
          )}
        </div>
      </section>

      <section className="cta-section">
        <div className="container cta-panel">
          <div>
            <p className="eyebrow eyebrow-light">Your next step can be simple</p>
            <h2>Start with what you need today.</h2>
            <p>Explore the HealthFlow experience and find a path that feels right for you.</p>
          </div>
          <Link className="btn btn-white" to="/doctors">
            Explore providers <FiArrowRight aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}

export default HomePage;
