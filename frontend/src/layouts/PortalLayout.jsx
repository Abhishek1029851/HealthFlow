import { useState } from "react";
import { FiArrowUpRight } from "react-icons/fi";
import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const navigation = {
  patient: [
    ["", "Dashboard"],
    ["profile", "My profile"],
    ["book", "Book appointment"],
    ["appointments", "My appointments"],
    ["consultation", "Online consultation"],
    ["history", "Consultation history"],
  ],
  doctor: [
    ["", "Dashboard"],
    ["profile", "Doctor profile"],
    ["availability", "Manage availability"],
    ["appointments", "Appointments"],
    ["patients", "Patient details"],
    ["consultation", "Consultation room"],
    ["prescriptions", "Prescriptions"],
  ],
  admin: [
    ["", "Dashboard"],
    ["doctors", "Manage doctors"],
    ["patients", "Manage patients"],
    ["appointments", "Manage appointments"],
    ["specializations", "Specializations"],
  ],
};

const roleTitles = {
  patient: "Patient portal",
  doctor: "Doctor workspace",
  admin: "Admin console",
};

function PortalLayout({ role }) {
  const items = navigation[role];
  const { user, logout } = useAuth();
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    setLogoutError("");
    try {
      await logout();
    } catch {
      setLogoutError("Sign out could not reach the server. Please try again.");
    }
  }

  return (
    <div className="portal-shell">
      <aside className="portal-sidebar">
        <Link className="brand portal-brand" to="/" aria-label="HealthFlow home">
          <span className="brand-mark" aria-hidden="true">+</span>
          <span>health<span className="brand-accent">flow</span></span>
        </Link>
        <div className="portal-role-label">{roleTitles[role]}</div>
        <nav className="portal-nav" aria-label={`${roleTitles[role]} navigation`}>
          {items.map(([path, label]) => {
            const to = path ? `/${role}/${path}` : `/${role}`;
            return (
              <NavLink
                key={path || "dashboard"}
                to={to}
                end={!path}
                className={({ isActive }) => `portal-nav-link${isActive ? " active" : ""}`}
              >
                {label}
              </NavLink>
            );
          })}
        </nav>
        <div className="portal-sidebar-bottom">
          <p>Need help?</p>
          <Link to="/contact">Contact HealthFlow <FiArrowUpRight aria-hidden="true" /></Link>
        </div>
      </aside>
      <div className="portal-main">
        <header className="portal-topbar">
          <div>
            <span className="portal-topbar-title">{roleTitles[role]}</span>
            <span className="preview-tag">{user?.firstName}</span>
          </div>
          <button className="btn btn-quiet" type="button" onClick={handleLogout}>Sign out</button>
        </header>
        {logoutError && <p className="header-error portal-logout-error" role="alert">{logoutError}</p>}
        <main className="portal-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default PortalLayout;
