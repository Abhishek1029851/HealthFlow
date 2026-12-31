import { FiArrowUpRight, FiCalendar, FiClock, FiUsers } from "react-icons/fi";
import { Link, useLocation } from "react-router-dom";
import PageIntro from "../components/PageIntro.jsx";

const pages = {
  "/patient": {
    role: "patient",
    title: "Your care, in one place.",
    description: "Keep track of appointments and care conversations from your patient dashboard.",
    metrics: [["Upcoming appointments", FiCalendar], ["Care history", FiClock], ["Care team", FiUsers]],
    actions: [["Find a doctor", "/doctors"], ["View appointments", "/patient/appointments"]],
  },
  "/patient/profile": {
    role: "patient",
    title: "My profile",
    description: "Your personal details and preferences will be managed here.",
  },
  "/patient/book": {
    role: "patient",
    title: "Book an appointment",
    description: "Choose a provider, date, and available time when booking is connected.",
    actions: [["Explore approved providers", "/doctors"]],
  },
  "/patient/appointments": {
    role: "patient",
    title: "My appointments",
    description: "Upcoming and previous appointments will appear here after you sign in.",
  },
  "/doctor": {
    role: "doctor",
    title: "Good day, doctor.",
    description: "A focused overview of your appointments and practice will live here.",
    metrics: [["Pending requests", FiCalendar], ["Upcoming visits", FiClock], ["Patients", FiUsers]],
    actions: [["Manage availability", "/doctor/availability"], ["View appointments", "/doctor/appointments"]],
  },
  "/doctor/profile": {
    role: "doctor",
    title: "Your professional profile",
    description: "Manage your qualifications, specialty, experience, and consultation fee.",
  },
  "/doctor/availability": {
    role: "doctor",
    title: "Manage availability",
    description: "Set your working days, time slots, and exceptions for appointments.",
  },
  "/doctor/appointments": {
    role: "doctor",
    title: "Appointment management",
    description: "Review appointment requests and manage your upcoming schedule.",
  },
  "/doctor/patients": {
    role: "doctor",
    title: "Patient details",
    description: "Patient information will only be shown to the authorized care team.",
  },
};

function PortalPage({ role }) {
  const { pathname } = useLocation();
  const page = pages[pathname];

  if (!page || page.role !== role) {
    return <PageIntro title="Page not found" description="This portal page is not part of the current preview." />;
  }

  return (
    <div className="portal-page">
      <PageIntro eyebrow={role === "admin" ? "Platform management" : "Your workspace"} title={page.title} description={page.description} />
      {page.metrics && (
        <div className="metric-grid">
          {page.metrics.map(([label, Icon]) => (
            <article className="metric-card" key={label}>
              <span className="metric-icon"><Icon aria-hidden="true" /></span>
              <span className="metric-value">—</span>
              <span className="metric-label">{label}</span>
              <small>Available when connected</small>
            </article>
          ))}
        </div>
      )}
      {page.actions && (
        <div className="portal-actions">
          {page.actions.map(([label, to]) => (
            <Link className="portal-action-card" to={to} key={label}>
              <span>{label}</span><FiArrowUpRight aria-hidden="true" />
            </Link>
          ))}
        </div>
      )}
      <section className="portal-empty-panel">
        <div className="portal-empty-icon"><FiCalendar aria-hidden="true" /></div>
        <div>
          <h2>{page.metrics ? "Your workspace is ready for the next phase." : "This view is a UI preview."}</h2>
          <p>Live records and actions will be added with authentication, database, and feature implementation.</p>
        </div>
      </section>
    </div>
  );
}

export default PortalPage;
