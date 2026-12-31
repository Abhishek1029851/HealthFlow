import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { roleHome } from "../../utils/role-routes.js";

const copy = {
  login: {
    eyebrow: "Welcome back",
    title: "Log in to HealthFlow",
    description: "Your care journey, all in one place.",
    submit: "Log in",
  },
  patient: {
    eyebrow: "Your care journey starts here",
    title: "Create a patient account",
    description: "A few details will help us set up your account.",
    submit: "Create patient account",
  },
  doctor: {
    eyebrow: "Join the HealthFlow community",
    title: "Register as a doctor",
    description: "Create your account; professional profile setup follows.",
    submit: "Create doctor account",
  },
};

function getErrorMessage(error) {
  return error.response?.data?.error?.message || "We couldn’t complete that request. Please try again.";
}

function AuthPage({ mode }) {
  const content = copy[mode];
  const isLogin = mode === "login";
  const isDoctor = mode === "doctor";
  const { user, status, login, registerPatient, registerDoctor } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [values, setValues] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
  });
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (status === "loading") {
    return (
      <section className="auth-section">
        <div className="container auth-gate-card" role="status">
          Checking your HealthFlow session…
        </div>
      </section>
    );
  }

  if (user) {
    const returnTo = location.state?.from;
    const destination = returnTo?.pathname
      ? `${returnTo.pathname}${returnTo.search || ""}`
      : roleHome(user.role);
    return <Navigate to={destination} replace />;
  }

  function updateField(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const result = isLogin
        ? await login({ email: values.email, password: values.password })
        : isDoctor
          ? await registerDoctor(values)
          : await registerPatient(values);
      const returnTo = location.state?.from;
      const destination = returnTo?.pathname
        ? `${returnTo.pathname}${returnTo.search || ""}`
        : roleHome(result.user.role);
      navigate(destination, { replace: true });
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="auth-section">
      <div className="container auth-container">
        <div className="auth-aside">
          <span className="auth-aside-mark" aria-hidden="true">+</span>
          <p className="eyebrow eyebrow-light">Care, on your terms</p>
          <h2>One more step toward feeling supported.</h2>
          <p>HealthFlow brings your care journey closer together.</p>
          <span className="auth-aside-note">Session tokens stay in HTTP-only cookies, not browser storage.</span>
        </div>
        <div className="auth-card">
          <p className="eyebrow">{content.eyebrow}</p>
          <h1>{content.title}</h1>
          <p className="auth-description">{content.description}</p>
          {!isLogin && isDoctor && (
            <div className="preview-notice" role="status">
              Doctor accounts need a completed professional profile and admin
              approval before receiving appointment bookings.
            </div>
          )}
          {errorMessage && (
            <div className="auth-error" role="alert">{errorMessage}</div>
          )}
          <form className="auth-form" onSubmit={handleSubmit}>
            {!isLogin && (
              <>
                <div className="form-field">
                  <label htmlFor="firstName">First name</label>
                  <input
                    id="firstName"
                    name="firstName"
                    type="text"
                    autoComplete="given-name"
                    value={values.firstName}
                    onChange={updateField}
                    maxLength={80}
                    required
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="lastName">Last name</label>
                  <input
                    id="lastName"
                    name="lastName"
                    type="text"
                    autoComplete="family-name"
                    value={values.lastName}
                    onChange={updateField}
                    maxLength={80}
                    required
                  />
                </div>
              </>
            )}
            <div className="form-field">
              <label htmlFor="email">Email address</label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={values.email}
                onChange={updateField}
                maxLength={254}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete={isLogin ? "current-password" : "new-password"}
                placeholder={isLogin ? "Your password" : "At least 12 characters"}
                value={values.password}
                onChange={updateField}
                minLength={isLogin ? 1 : 12}
                maxLength={72}
                required
              />
            </div>
            <button
              className="btn btn-primary-custom w-100"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Please wait…" : content.submit}
            </button>
          </form>
          <p className="auth-switch">
            {isLogin ? "New to HealthFlow?" : "Already have an account?"}{" "}
            <Link
              to={isLogin ? "/register/patient" : "/login"}
              state={location.state?.from ? location.state : undefined}
            >
              {isLogin ? "Create an account" : "Log in"}
            </Link>
          </p>
          {!isLogin && (
            <p className="auth-switch secondary-switch">
              {isDoctor ? "Registering as a patient?" : "Joining as a doctor?"}{" "}
              <Link to={isDoctor ? "/register/patient" : "/register/doctor"}>
                {isDoctor ? "Patient registration" : "Doctor registration"}
              </Link>
            </p>
          )}
        </div>
      </div>
    </section>
  );
}

export default AuthPage;
