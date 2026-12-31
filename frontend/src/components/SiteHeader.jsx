import { useState } from "react";
import { FiMenu, FiPlus, FiX } from "react-icons/fi";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { roleHome } from "../utils/role-routes.js";

const navigation = [
  ["Find a doctor", "/doctors"],
  ["About us", "/about"],
  ["Contact", "/contact"],
];

function SiteHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const closeMenu = () => setMenuOpen(false);

  async function handleLogout() {
    setLogoutError("");
    try {
      await logout();
      closeMenu();
      navigate("/");
    } catch {
      setLogoutError("Sign out could not reach the server. Please try again.");
    }
  }

  return (
    <header className="site-header">
      <div className="container site-header-inner">
        <Link className="brand" to="/" onClick={closeMenu} aria-label="HealthFlow home">
          <span className="brand-mark" aria-hidden="true">
            <FiPlus />
          </span>
          <span>health<span className="brand-accent">flow</span></span>
        </Link>

        <button
          className="mobile-menu-toggle"
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <FiX /> : <FiMenu />}
        </button>

        <nav className={`site-nav${menuOpen ? " is-open" : ""}`} aria-label="Main navigation">
          {navigation.map(([label, to]) => (
            <NavLink
              key={to}
              to={to}
              onClick={closeMenu}
              className={({ isActive }) => (isActive ? "nav-link active" : "nav-link")}
            >
              {label}
            </NavLink>
          ))}
          <div className="nav-actions">
            {user ? (
              <>
                <Link className="btn btn-quiet" to={roleHome(user.role)} onClick={closeMenu}>
                  My workspace
                </Link>
                <button className="btn btn-primary-custom" type="button" onClick={handleLogout}>
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link className="btn btn-quiet" to="/login" onClick={closeMenu}>
                  Log in
                </Link>
                <Link className="btn btn-primary-custom" to="/register/patient" onClick={closeMenu}>
                  Get started
                </Link>
              </>
            )}
          </div>
          {logoutError && <p className="header-error" role="alert">{logoutError}</p>}
        </nav>
      </div>
    </header>
  );
}

export default SiteHeader;
