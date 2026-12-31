import { Link } from "react-router-dom";

function NotFoundPage() {
  return (
    <main className="not-found-page">
      <p className="eyebrow">404 · Page not found</p>
      <h1>We can’t find that page.</h1>
      <p>It may have moved, or the link may be incorrect.</p>
      <Link className="btn btn-primary-custom" to="/">Return to HealthFlow</Link>
    </main>
  );
}

export default NotFoundPage;
