import { useEffect, useState } from "react";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import { Link } from "react-router-dom";
import PageIntro from "../../components/PageIntro.jsx";
import { doctorService } from "../../services/doctor.service.js";

const weekdays = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function emptyWeek() {
  return weekdays.map((_, weekday) => ({ weekday, slots: [] }));
}

function DoctorAvailabilityPage() {
  const [schedules, setSchedules] = useState(emptyWeek);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingDay, setIsSavingDay] = useState(null);
  const [profileRequired, setProfileRequired] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function loadAvailability() {
      try {
        const profile = await doctorService.getProfile();
        if (!active) return;
        if (!profile) {
          setProfileRequired(true);
          return;
        }

        const existingSchedules = await doctorService.getAvailability();
        if (!active) return;
        const week = emptyWeek();
        for (const schedule of existingSchedules) {
          week[schedule.weekday] = {
            weekday: schedule.weekday,
            slots: schedule.slots,
          };
        }
        setSchedules(week);
      } catch {
        if (active) setErrorMessage("We couldn’t load your availability. Please try again.");
      } finally {
        if (active) setIsLoading(false);
      }
    }

    void loadAvailability();
    return () => {
      active = false;
    };
  }, []);

  function updateSlot(weekday, slotIndex, field, value) {
    setSchedules((current) =>
      current.map((schedule) =>
        schedule.weekday === weekday
          ? {
              ...schedule,
              slots: schedule.slots.map((slot, index) =>
                index === slotIndex ? { ...slot, [field]: value } : slot,
              ),
            }
          : schedule,
      ),
    );
    setSuccessMessage("");
  }

  function addSlot(weekday) {
    setSchedules((current) =>
      current.map((schedule) =>
        schedule.weekday === weekday
          ? {
              ...schedule,
              slots: [
                ...schedule.slots,
                { startTime: "09:00", endTime: "10:00", slotDurationMinutes: 30 },
              ],
            }
          : schedule,
      ),
    );
    setSuccessMessage("");
  }

  function removeSlot(weekday, slotIndex) {
    setSchedules((current) =>
      current.map((schedule) =>
        schedule.weekday === weekday
          ? { ...schedule, slots: schedule.slots.filter((_, index) => index !== slotIndex) }
          : schedule,
      ),
    );
    setSuccessMessage("");
  }

  async function saveSchedule(schedule) {
    setIsSavingDay(schedule.weekday);
    setErrorMessage("");
    setSuccessMessage("");
    try {
      const saved = await doctorService.saveAvailability({
        weekday: schedule.weekday,
        slots: schedule.slots.map((slot) => ({
          startTime: slot.startTime,
          endTime: slot.endTime,
          slotDurationMinutes: Number(slot.slotDurationMinutes),
        })),
      });
      setSchedules((current) =>
        current.map((item) => item.weekday === saved.weekday ? saved : item),
      );
      setSuccessMessage(`${weekdays[saved.weekday]} availability saved.`);
    } catch (error) {
      setErrorMessage(
        error.response?.data?.error?.message || "We couldn’t save that day’s availability.",
      );
    } finally {
      setIsSavingDay(null);
    }
  }

  return (
    <div className="portal-page">
      <PageIntro
        eyebrow="Weekly schedule"
        title="Set your availability."
        description="These recurring hours use the practice time zone on your professional profile. Date exceptions will be added in a later phase."
      />
      {profileRequired && (
        <div className="doctor-review-notice" role="status">
          <strong>Complete your professional profile first.</strong>
          <p>Availability is associated with a doctor profile and its time zone.</p>
          <Link to="/doctor/profile">Go to professional profile</Link>
        </div>
      )}
      {errorMessage && <div className="auth-error patient-request-error" role="alert">{errorMessage}</div>}
      {successMessage && <div className="profile-success patient-request-error" role="status">{successMessage}</div>}
      {isLoading ? (
        <div className="patient-loading" role="status">Loading your weekly schedule…</div>
      ) : !profileRequired && (
        <div className="availability-week">
          {schedules.map((schedule) => (
            <section className="availability-day-card" key={schedule.weekday}>
              <div className="availability-day-heading">
                <h2>{weekdays[schedule.weekday]}</h2>
                <button
                  type="button"
                  className="availability-add-button"
                  onClick={() => addSlot(schedule.weekday)}
                  disabled={schedule.slots.length >= 12}
                >
                  <FiPlus aria-hidden="true" /> Add hours
                </button>
              </div>
              {schedule.slots.length ? (
                <div className="availability-slots">
                  {schedule.slots.map((slot, index) => (
                    <div className="availability-slot-row" key={`${schedule.weekday}-${index}`}>
                      <div className="form-field">
                        <label htmlFor={`start-${schedule.weekday}-${index}`}>Start time</label>
                        <input
                          id={`start-${schedule.weekday}-${index}`}
                          type="time"
                          value={slot.startTime}
                          onChange={(event) => updateSlot(schedule.weekday, index, "startTime", event.target.value)}
                        />
                      </div>
                      <div className="form-field">
                        <label htmlFor={`end-${schedule.weekday}-${index}`}>End time</label>
                        <input
                          id={`end-${schedule.weekday}-${index}`}
                          type="time"
                          value={slot.endTime}
                          onChange={(event) => updateSlot(schedule.weekday, index, "endTime", event.target.value)}
                        />
                      </div>
                      <div className="form-field">
                        <label htmlFor={`duration-${schedule.weekday}-${index}`}>Visit length</label>
                        <select
                          id={`duration-${schedule.weekday}-${index}`}
                          value={slot.slotDurationMinutes}
                          onChange={(event) => updateSlot(schedule.weekday, index, "slotDurationMinutes", event.target.value)}
                        >
                          {[15, 20, 30, 45, 60, 90].map((minutes) => (
                            <option key={minutes} value={minutes}>{minutes} min</option>
                          ))}
                        </select>
                      </div>
                      <button
                        type="button"
                        className="availability-remove-button"
                        aria-label={`Remove ${weekdays[schedule.weekday]} time slot ${index + 1}`}
                        onClick={() => removeSlot(schedule.weekday, index)}
                      >
                        <FiTrash2 aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="availability-empty">No hours set for this day.</p>
              )}
              <button
                className="btn btn-primary-custom availability-save-button"
                type="button"
                disabled={isSavingDay !== null}
                onClick={() => saveSchedule(schedule)}
              >
                {isSavingDay === schedule.weekday ? "Saving…" : "Save day"}
              </button>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

export default DoctorAvailabilityPage;
