import { useEffect, useState } from "react";
import { FiEdit2, FiPlus } from "react-icons/fi";
import PageIntro from "../../components/PageIntro.jsx";
import { adminService } from "../../services/admin.service.js";

const emptyForm = {
  name: "",
  slug: "",
  description: "",
  isActive: true,
};

function slugify(value) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function AdminSpecializationsPage() {
  const [specializations, setSpecializations] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingId, setSavingId] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    adminService
      .getSpecializations()
      .then((result) => {
        if (active) setSpecializations(result);
      })
      .catch(() => {
        if (active) setError("Specializations could not be loaded. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [reloadKey]);

  function resetForm() {
    setEditingId("");
    setSlugEdited(false);
    setForm(emptyForm);
    setMessage("");
  }

  function editSpecialization(specialization) {
    setEditingId(specialization._id);
    setSlugEdited(true);
    setForm({
      name: specialization.name,
      slug: specialization.slug,
      description: specialization.description || "",
      isActive: specialization.isActive,
    });
    setError("");
    setMessage("");
  }

  function updateField(event) {
    const { name, value, type, checked } = event.target;
    if (name === "name" && !slugEdited && !editingId) {
      setForm((current) => ({ ...current, name: value, slug: slugify(value) }));
      return;
    }
    if (name === "slug") setSlugEdited(true);
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  async function submitForm(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    try {
      if (editingId) {
        await adminService.updateSpecialization(editingId, form);
        setMessage("Specialization updated.");
        setForm(emptyForm);
        setSlugEdited(false);
      } else {
        await adminService.createSpecialization({
          name: form.name,
          slug: form.slug,
          description: form.description,
        });
        setMessage("Specialization created.");
        setForm(emptyForm);
        setSlugEdited(false);
      }
      setEditingId("");
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "The specialization could not be saved.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(specialization) {
    setSavingId(specialization._id);
    setError("");
    setMessage("");
    try {
      await adminService.updateSpecialization(specialization._id, {
        name: specialization.name,
        slug: specialization.slug,
        description: specialization.description || "",
        isActive: !specialization.isActive,
      });
      setMessage(
        `Specialization ${specialization.isActive ? "deactivated" : "activated"}.`,
      );
      setReloadKey((key) => key + 1);
    } catch (requestError) {
      setError(
        requestError.response?.data?.error?.message ||
          "The specialization status could not be changed.",
      );
    } finally {
      setSavingId("");
    }
  }

  return (
    <div className="portal-page">
      <PageIntro
        eyebrow="Catalog management"
        title="Manage specializations"
        description="Maintain the specialty categories available to doctor profiles. Deactivation hides a category from public discovery and new profile edits without deleting historical references."
      />
      {error && <div className="auth-error" role="alert">{error}</div>}
      {message && <div className="profile-success" role="status">{message}</div>}
      <div className="admin-specialization-layout">
        <form className="admin-specialization-form" onSubmit={submitForm}>
          <div className="admin-form-heading">
            <h2>{editingId ? "Edit specialization" : "Add specialization"}</h2>
            {editingId && (
              <button className="text-link" type="button" onClick={resetForm}>
                Cancel edit
              </button>
            )}
          </div>
          <label className="form-field">
            <span className="booking-field-label">Name</span>
            <input
              className="form-control"
              name="name"
              required
              maxLength="100"
              value={form.name}
              onChange={updateField}
            />
          </label>
          <label className="form-field">
            <span className="booking-field-label">URL slug</span>
            <input
              className="form-control"
              name="slug"
              required
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              maxLength="100"
              value={form.slug}
              onChange={updateField}
            />
            <small className="admin-form-hint">Lowercase letters, numbers, and single hyphens.</small>
          </label>
          <label className="form-field">
            <span className="booking-field-label">Description</span>
            <textarea
              className="form-control"
              name="description"
              rows="3"
              maxLength="500"
              value={form.description}
              onChange={updateField}
            />
          </label>
          {editingId && (
            <label className="admin-checkbox-field">
              <input
                type="checkbox"
                name="isActive"
                checked={form.isActive}
                onChange={updateField}
              />
              Active — visible in doctor profile setup and discovery
            </label>
          )}
          <button className="btn btn-primary-custom" type="submit" disabled={saving || Boolean(savingId)}>
            {editingId ? <FiEdit2 aria-hidden="true" /> : <FiPlus aria-hidden="true" />}
            {saving ? "Saving…" : editingId ? "Save changes" : "Create specialization"}
          </button>
        </form>

        <section className="admin-specialization-list" aria-label="Specialization catalog">
          <div className="admin-form-heading">
            <h2>Specialization catalog</h2>
            <span className="admin-result-count">{specializations.length} total</span>
          </div>
          {loading ? (
            <div className="patient-loading" role="status">Loading specializations…</div>
          ) : specializations.length ? (
            <div className="admin-record-list">
              {specializations.map((specialization) => (
                <article className="admin-specialization-card" key={specialization._id}>
                  <div className="admin-record-heading">
                    <div>
                      <h3>{specialization.name}</h3>
                      <code>{specialization.slug}</code>
                    </div>
                    <span className={`admin-account-status account-${specialization.isActive ? "active" : "suspended"}`}>
                      {specialization.isActive ? "active" : "inactive"}
                    </span>
                  </div>
                  {specialization.description && <p>{specialization.description}</p>}
                  <div className="admin-record-actions">
                    <button className="btn btn-outline-secondary btn-sm" type="button" onClick={() => editSpecialization(specialization)}>
                      <FiEdit2 aria-hidden="true" /> Edit
                    </button>
                    <button
                      className={specialization.isActive ? "btn btn-outline-danger btn-sm" : "btn btn-outline-success btn-sm"}
                      type="button"
                      disabled={Boolean(savingId) || editingId === specialization._id}
                      onClick={() => toggleActive(specialization)}
                    >
                      {savingId === specialization._id
                        ? "Saving…"
                        : specialization.isActive
                          ? "Deactivate"
                          : "Activate"}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="patient-empty-state">
              <h3>No specializations configured</h3>
              <p>Create a category to make it available in doctor profile setup.</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default AdminSpecializationsPage;
