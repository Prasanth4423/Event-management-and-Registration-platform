// Registration-form builder: list fields, add new ones, edit
// label/type/required/options, reorder, delete.
// Full Name / Email / Phone are default fields and cannot be deleted
// (the backend forbids deleting is_default fields).
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api, { apiErrorMessage } from '../api';
import EventSubNav from '../components/EventSubNav';
import { EmptyState, Spinner } from '../components/ui';

const FIELD_TYPES = [
  { value: 'short_text', label: 'Short text' },
  { value: 'long_text', label: 'Long text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio buttons' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'date', label: 'Date' },
];

// These types need a list of options (edited as comma-separated text).
const OPTION_TYPES = ['dropdown', 'radio', 'checkbox'];

export default function FormBuilder() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [fields, setFields] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [newField, setNewField] = useState({ label: '', field_type: 'short_text', required: false, options: '' });

  useEffect(() => {
    Promise.all([api.get(`/events/${id}/`), api.get(`/events/${id}/form-fields/`)])
      .then(([eventRes, fieldsRes]) => {
        setEvent(eventRes.data);
        setFields(fieldsRes.data);
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load the form.')))
      .finally(() => setLoading(false));
  }, [id]);

  // Options are stored on the server as an array; in the editor we
  // keep them as comma-separated text for easy editing.
  function optionsToText(options) {
    return Array.isArray(options) ? options.join(', ') : '';
  }

  function textToOptions(text) {
    return text.split(',').map((s) => s.trim()).filter(Boolean);
  }

  async function saveField(field, patch) {
    const updated = { ...field, ...patch };
    // Keep order stable: existing fields keep their order value.
    const payload = {
      label: updated.label,
      field_type: updated.field_type,
      required: updated.required,
      options: OPTION_TYPES.includes(updated.field_type)
        ? textToOptions(updated.optionsText ?? optionsToText(updated.options))
        : [],
      order: updated.order ?? 0,
    };
    const { data } = await api.put(`/events/${id}/form-fields/${field.id}/`, payload);
    setFields((prev) => prev.map((f) => (f.id === field.id ? { ...data, optionsText: optionsToText(data.options) } : f)));
  }

  async function handleAddField(e) {
    e.preventDefault();
    if (!newField.label.trim()) return;
    setError('');
    try {
      const payload = {
        label: newField.label.trim(),
        field_type: newField.field_type,
        required: newField.required,
        options: OPTION_TYPES.includes(newField.field_type) ? textToOptions(newField.options) : [],
        order: fields.length,
      };
      const { data } = await api.post(`/events/${id}/form-fields/`, payload);
      setFields((prev) => [...prev, { ...data, optionsText: optionsToText(data.options) }]);
      setNewField({ label: '', field_type: 'short_text', required: false, options: '' });
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not add the field.'));
    }
  }

  async function handleDelete(field) {
    if (!window.confirm(`Delete the field “${field.label}”?`)) return;
    try {
      await api.delete(`/events/${id}/form-fields/${field.id}/`);
      setFields((prev) => prev.filter((f) => f.id !== field.id));
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete the field.'));
    }
  }

  function moveField(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    [next[index], next[target]] = [next[target], next[index]];
    // Persist the new order by updating each field's order value.
    next.forEach((f, i) => {
      if (f.order !== i) {
        api.put(`/events/${id}/form-fields/${f.id}/`, {
          label: f.label,
          field_type: f.field_type,
          required: f.required,
          options: f.options || [],
          order: i,
        }).catch(() => {});
      }
    });
    setFields(next.map((f, i) => ({ ...f, order: i })));
  }

  if (loading) return <Spinner label="Loading form…" />;
  if (error && fields.length === 0) return <p className="alert alert-error">{error}</p>;

  return (
    <div>
      <EventSubNav eventId={id} eventName={event?.name} />
      <h1>Registration form</h1>
      <p className="muted">
        Full Name, Email and Phone are always required — they are part of every
        registration and cannot be removed.
      </p>

      {error && <p className="alert alert-error">{error}</p>}
      {notice && <p className="alert alert-success">{notice}</p>}

      {fields.length === 0 && (
        <EmptyState title="No fields yet" hint="Add your first custom field below." />
      )}

      <div className="field-list">
        {fields.map((field, i) => (
          <div key={field.id} className="card field-editor">
            <div className="field-editor-head">
              <input
                className="field-label-input"
                value={field.label}
                onChange={(e) => setFields((prev) => prev.map((f) => (f.id === field.id ? { ...f, label: e.target.value } : f)))}
                onBlur={() => saveField(field, {}).catch((err) => setError(apiErrorMessage(err)))}
                aria-label="Field label"
              />
              <span className="badge">{field.is_default ? 'Default' : 'Custom'}</span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => moveField(i, -1)} disabled={i === 0}>↑</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => moveField(i, 1)} disabled={i === fields.length - 1}>↓</button>
              {!field.is_default && (
                <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(field)}>
                  Delete
                </button>
              )}
            </div>
            <div className="form-row">
              <label className="field">
                <span>Type</span>
                <select
                  value={field.field_type}
                  onChange={(e) => {
                    const next = { ...field, field_type: e.target.value };
                    setFields((prev) => prev.map((f) => (f.id === field.id ? next : f)));
                    saveField(next, {}).catch((err) => setError(apiErrorMessage(err)));
                  }}
                >
                  {FIELD_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </label>
              <label className="field checkbox-field">
                <input
                  type="checkbox"
                  checked={field.required}
                  onChange={(e) => {
                    const next = { ...field, required: e.target.checked };
                    setFields((prev) => prev.map((f) => (f.id === field.id ? next : f)));
                    saveField(next, {}).catch((err) => setError(apiErrorMessage(err)));
                  }}
                />
                <span>Required</span>
              </label>
            </div>
            {OPTION_TYPES.includes(field.field_type) && (
              <label className="field">
                <span>Options (comma-separated)</span>
                <input
                  value={field.optionsText ?? optionsToText(field.options)}
                  onChange={(e) =>
                    setFields((prev) => prev.map((f) => (f.id === field.id ? { ...f, optionsText: e.target.value } : f)))
                  }
                  onBlur={() => saveField(field, {}).catch((err) => setError(apiErrorMessage(err)))}
                  placeholder="Option A, Option B, Option C"
                />
              </label>
            )}
          </div>
        ))}
      </div>

      <form className="card form-card wide" onSubmit={handleAddField}>
        <h2 className="section-heading">Add a field</h2>
        <div className="form-row">
          <label className="field">
            <span>Label *</span>
            <input value={newField.label} onChange={(e) => setNewField({ ...newField, label: e.target.value })} required />
          </label>
          <label className="field">
            <span>Type</span>
            <select value={newField.field_type} onChange={(e) => setNewField({ ...newField, field_type: e.target.value })}>
              {FIELD_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </label>
          <label className="field checkbox-field">
            <input
              type="checkbox"
              checked={newField.required}
              onChange={(e) => setNewField({ ...newField, required: e.target.checked })}
            />
            <span>Required</span>
          </label>
        </div>
        {OPTION_TYPES.includes(newField.field_type) && (
          <label className="field">
            <span>Options (comma-separated)</span>
            <input
              value={newField.options}
              onChange={(e) => setNewField({ ...newField, options: e.target.value })}
              placeholder="Option A, Option B, Option C"
            />
          </label>
        )}
        <button className="btn btn-primary" type="submit">
          + Add field
        </button>
      </form>
    </div>
  );
}
