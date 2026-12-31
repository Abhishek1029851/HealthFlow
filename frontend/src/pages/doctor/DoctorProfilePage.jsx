import { useEffect, useState } from "react";
import PageIntro from "../../components/PageIntro.jsx";
import { doctorService } from "../../services/doctor.service.js";

function localTimeZone() {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
}

function DoctorProfilePage() {
  const [profile, setProfile] = useState(null);
  const [specializations, setSpecializations] = useState([]);
  const [values, setValues] = useState({
    specializationIds: [],
    qualificationsText: "",
    yearsExperience: "0",
    consultationFee: "",
    bio: "",
    city: "",
    region: "",
    country: "",
    timeZone: localTimeZone(),
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([doctorService.getProfile(), doctorService.getSpecializations()])
      .then(([doctorProfile, specializationList]) => {
        if (!active) return;
        setProfile(doctorProfile);
        setSpecializations(specializationList);
        if (doctorProfile) {
          setValues({
            specializationIds: doctorProfile.specializations.map((item) => item.id),
            qualificationsText: (doctorProfile.qualifications || []).join("\n"),
            yearsExperience: String(doctorProfile.yearsExperience),
            consultationFee: (doctorProfile.consultationFeeCents / 100).toFixed(2),
            bio: doctorProfile.bio,
            city: doctorProfile.location?.city || "",
            region: doctorProfile.location?.region || "",
            country: doctorProfile.location?.country || "",
            timeZone: doctorProfile.timeZone,
          });
        }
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
  }, []);

  function updateField(event) {
    setValues((current) => ({ ...current, [event.target.name]: event.target.value }));
    setSuccessMessage("");
  }

  function toggleSpecialization(id) {
    setValues((current) => ({
      ...current,
      specializationIds: current.specializationIds.includes(id)
        ? current.specializationIds.filter((specializationId) => specializationId !== id)
        : [...current.specializationIds, id],
    }));
    setSuccessMessage("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setIsSaving(true);
    setErrorMessage("");
    setSuccessMessage("");

    try {
      const savedProfile = await doctorService.updateProfile({
        specializationIds: values.specializationIds,
        qualifications: values.qualificationsText
          .split("\n")
          .map((qualification) => qualification.trim())
          .filter(Boolean),
        yearsExperience: Number(values.yearsExperience),
        consultationFeeCents: Math.round(Number(values.consultationFee) * 100),
        currency: "USD",
        bio: values.bio,
        location: {
          city: values.city,
          region: values.region,
          country: values.country,
        },
        timeZone: values.timeZone,
      });
      setProfile(savedProfile);
      setSuccessMessage("Profile saved. It will need administrator approval before receiving bookings.");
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
        eyebrow="Professional profile"
        title="Tell patients about your practice."
        description="Your profile must be approved before patients can book appointments."
      />
      {isLoading ? (
        <div className="patient-loading" role="status">Loading your professional profile…</div>
      ) : (
        <form className="patient-profile-card doctor-profile-form" onSubmit={handleSubmit}>
          {profile && (
            <div className={`doctor-review-status review-${profile.registrationStatus}`} role="status">
              Profile status: <strong>{profile.registrationStatus}</strong>
              {profile.rejectionReason && <span> — {profile.rejectionReason}</span>}
            </div>
          )}
          {errorMessage && <div className="auth-error" role="alert">{errorMessage}</div>}
          {successMessage && <div className="profile-success" role="status">{successMessage}</div>}
          <fieldset className="specialization-fieldset">
            <legend>Specializations <span>(choose 1–5)</span></legend>
            {specializations.length ? (
              <div className="specialization-options">
                {specializations.map((specialization) => (
                  <label className="specialization-option" key={specialization._id}>
                    <input
                      type="checkbox"
                      checked={values.specializationIds.includes(specialization._id)}
                      disabled={
                        !values.specializationIds.includes(specialization._id) &&
                        values.specializationIds.length >= 5
                      }
                      onChange={() => toggleSpecialization(specialization._id)}
                    />
                    <span>{specialization.name}</span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="muted">No active specializations are configured yet.</p>
            )}
          </fieldset>
          <div className="patient-profile-grid">
            <div className="form-field">
              <label htmlFor="doctor-qualifications">Qualifications <span>(one per line)</span></label>
              <textarea
                id="doctor-qualifications"
                name="qualificationsText"
                value={values.qualificationsText}
                onChange={updateField}
                rows="3"
                maxLength={1600}
                placeholder="MD&#10;Board certification"
              />
            </div>
            <div className="form-field">
              <label htmlFor="doctor-experience">Years of experience</label>
              <input
                id="doctor-experience"
                name="yearsExperience"
                type="number"
                min="0"
                max="80"
                step="1"
                value={values.yearsExperience}
                onChange={updateField}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="doctor-fee">Consultation fee (USD)</label>
              <input
                id="doctor-fee"
                name="consultationFee"
                type="number"
                min="0"
                max="100000"
                step="0.01"
                value={values.consultationFee}
                onChange={updateField}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="doctor-time-zone">Practice time zone</label>
              <input
                id="doctor-time-zone"
                name="timeZone"
                value={values.timeZone}
                onChange={updateField}
                placeholder="America/Chicago"
                maxLength={100}
                required
              />
            </div>
            <div className="form-field">
              <label htmlFor="doctor-city">City</label>
              <input id="doctor-city" name="city" value={values.city} onChange={updateField} maxLength={100} />
            </div>
            <div className="form-field">
              <label htmlFor="doctor-region">State / region</label>
              <input id="doctor-region" name="region" value={values.region} onChange={updateField} maxLength={100} />
            </div>
            <div className="form-field">
              <label htmlFor="doctor-country">Country</label>
              <input id="doctor-country" name="country" value={values.country} onChange={updateField} maxLength={100} />
            </div>
            <div className="form-field doctor-bio-field">
              <label htmlFor="doctor-bio">About your practice</label>
              <textarea
                id="doctor-bio"
                name="bio"
                value={values.bio}
                onChange={updateField}
                rows="4"
                maxLength={3000}
              />
            </div>
          </div>
          <button
            className="btn btn-primary-custom"
            type="submit"
            disabled={isSaving || specializations.length === 0 || values.specializationIds.length === 0}
          >
            {isSaving ? "Saving…" : "Save professional profile"}
          </button>
        </form>
      )}
    </div>
  );
}

export default DoctorProfilePage;
