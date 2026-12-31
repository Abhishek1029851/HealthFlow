import { useEffect, useState } from "react";
import PageIntro from "../../components/PageIntro.jsx";
import { patientService } from "../../services/patient.service.js";

function getLocalTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

function PatientProfilePage() {
  const [profile, setProfile] = useState(null);
  const [values, setValues] = useState({
    firstName: "",
    lastName: "",
    phoneNumber: "",
    timeZone: getLocalTimeZone(),
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setIsLoading(true);
    setErrorMessage("");
    patientService
      .getProfile()
      .then((result) => {
        if (!active) return;
        setProfile(result);
        setValues({
          firstName: result.firstName,
          lastName: result.lastName,
          phoneNumber: result.phoneNumber,
          timeZone: result.timeZone || getLocalTimeZone(),
        });
      })
      .catch(() => {
        if (active) setErrorMessage("We couldn’t load your profile. Please try again.");
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  function updateField(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
    setSuccessMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const updatedProfile = await patientService.updateProfile(values);
      setProfile(updatedProfile);
      setValues({
        firstName: updatedProfile.firstName,
        lastName: updatedProfile.lastName,
        phoneNumber: updatedProfile.phoneNumber,
        timeZone: updatedProfile.timeZone || getLocalTimeZone(),
      });
      setSuccessMessage("Your profile has been saved.");
    } catch (error) {
      setErrorMessage(
        error.response?.data?.error?.message || "We couldn’t save your profile. Please try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="portal-page">
      <PageIntro
        eyebrow="Patient account"
        title="My profile"
        description="Keep your contact details and time-zone preference up to date."
      />
      {isLoading ? (
        <div className="patient-loading" role="status">Loading your profile…</div>
      ) : profile ? (
        <form className="patient-profile-card" onSubmit={handleSubmit}>
          {errorMessage && <div className="auth-error" role="alert">{errorMessage}</div>}
          {successMessage && <div className="profile-success" role="status">{successMessage}</div>}
          <div className="patient-profile-grid">
            <div className="form-field">
              <label htmlFor="patient-first-name">First name</label>
              <input
                id="patient-first-name"
                name="firstName"
                value={values.firstName}
                onChange={updateField}
                autoComplete="given-name"
                maxLength={80}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="patient-last-name">Last name</label>
              <input
                id="patient-last-name"
                name="lastName"
                value={values.lastName}
                onChange={updateField}
                autoComplete="family-name"
                maxLength={80}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="patient-email">Email address</label>
              <input id="patient-email" value={profile.email} readOnly />
              <small>Email changes will require a verified account workflow.</small>
            </div>
            <div className="form-field">
              <label htmlFor="patient-phone">Phone number <span>(optional, E.164)</span></label>
              <input
                id="patient-phone"
                name="phoneNumber"
                type="tel"
                value={values.phoneNumber}
                onChange={updateField}
                autoComplete="tel"
                placeholder="+15551234567"
                pattern="\\+[1-9][0-9]{7,14}"
                maxLength={16}
              />
            </div>
            <div className="form-field patient-timezone-field">
              <label htmlFor="patient-time-zone">Preferred time zone</label>
              <input
                id="patient-time-zone"
                name="timeZone"
                value={values.timeZone}
                onChange={updateField}
                placeholder="America/Chicago"
                maxLength={100}
                required
              />
              <small>Use an IANA time-zone name, such as America/Chicago.</small>
            </div>
          </div>
          <button className="btn btn-primary-custom" type="submit" disabled={isSaving}>
            {isSaving ? "Saving…" : "Save profile"}
          </button>
        </form>
      ) : (
        <div className="auth-error" role="alert">
          {errorMessage}{" "}
          <button type="button" className="inline-retry" onClick={() => setReloadKey((key) => key + 1)}>
            Try again
          </button>
        </div>
      )}
    </div>
  );
}

export default PatientProfilePage;
