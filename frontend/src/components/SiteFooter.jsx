import { Link } from "react-router-dom";

function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container footer-main">
        <div className="footer-brand">
          <Link className="brand brand-light" to="/">
            <span className="brand-mark" aria-hidden="true">+</span>
            <span>health<span className="brand-accent">flow</span></span>
          </Link>
          <p>Care that fits your life. Find the right support, right when you need it.</p>
        </div>
        <div className="footer-links">
          <div>
            <h2>Explore</h2>
            <Link to="/doctors">Find a doctor</Link>
            <Link to="/about">About HealthFlow</Link>
          </div>
          <div>
            <h2>Get in touch</h2>
            <Link to="/contact">Contact us</Link>
            <a href="mailto:hello@healthflow.example">hello@healthflow.example</a>
          </div>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} HealthFlow</span>
        <span>Designed for more connected care.</span>
      </div>
    </footer>
  );
}

export default SiteFooter;
