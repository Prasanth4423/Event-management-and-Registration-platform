// Create-event form. Banner/logo are files, so the whole form is
// submitted as multipart FormData (not JSON).
// The same form doubles as the edit form: when an `id` URL param is
// present it pre-fills from the event and PATCHes instead of POSTing.
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { apiErrorMessage } from '../api';
import { Spinner } from '../components/ui';

const CATEGORIES = ['Technology', 'Cultural', 'Workshop', 'Sports', 'Conference', 'Other'];

const EMPTY_FORM = {
  name: '',
  description: '',
  category: 'Technology',
  date: '',
  start_time: '',
  end_time: '',
  venue: '',
  is_online: false,
  organizer_name: '',
  organizer_email: '',
  organizer_phone: '',
  contact_info: '',
};

export default function EventCreate() {
  const navigate = useNavigate();
  const { id } = useParams(); // undefined when creating, set when editing
  const isEdit = Boolean(id);
  const [form, setForm] = useState(EMPTY_FORM);
  const [banner, setBanner] = useState(null);
  const [logo, setLogo] = useState(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(isEdit);

  // Edit mode: load the existing event into the form.
  useEffect(() => {
    if (!isEdit) return;
    api
      .get(`/events/${id}/`)
      .then((res) => {
        const d = res.data;
        setForm({
          name: d.name || '',
          description: d.description || '',
          category: d.category || 'Technology',
          date: d.date || '',
          start_time: d.start_time || '',
          end_time: d.end_time || '',
          venue: d.venue || '',
          is_online: Boolean(d.is_online),
          organizer_name: d.organizer_name || '',
          organizer_email: d.organizer_email || '',
          organizer_phone: d.organizer_phone || '',
          contact_info: d.contact_info || '',
        });
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load the event.')))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    // End time must be after start time (same-day events).
    if (form.start_time && form.end_time && form.end_time <= form.start_time) {
      setError('End time must be after the start time.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([key, value]) => {
        // Booleans need to be sent as strings in FormData.
        payload.append(key, typeof value === 'boolean' ? String(value) : value);
      });
      if (banner) payload.append('banner', banner);
      if (logo) payload.append('logo', logo);

      if (isEdit) {
        await api.patch(`/events/${id}/`, payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        navigate(`/events/${id}/manage`);
      } else {
        const { data } = await api.post('/events/', payload, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        // Straight into the landing-page builder for the new event.
        navigate(`/events/${data.id}/builder`);
      }
    } catch (err) {
      setError(apiErrorMessage(err, isEdit ? 'Could not save the event.' : 'Could not create the event.'));
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) return <Spinner label="Loading event…" />;

  return (
    <div>
      <h1>{isEdit ? 'Edit event details' : 'Create event'}</h1>
      <form className="card form-card wide" onSubmit={handleSubmit}>
        {error && <p className="alert alert-error">{error}</p>}

        <label className="field">
          <span>Event name *</span>
          <input value={form.name} onChange={(e) => update('name', e.target.value)} required />
        </label>

        <label className="field">
          <span>Description *</span>
          <textarea rows={4} value={form.description} onChange={(e) => update('description', e.target.value)} required />
        </label>

        <div className="form-row">
          <label className="field">
            <span>Category *</span>
            <select value={form.category} onChange={(e) => update('category', e.target.value)}>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Date *</span>
            <input type="date" value={form.date} onChange={(e) => update('date', e.target.value)} required />
          </label>
        </div>

        <div className="form-row">
          <label className="field">
            <span>Start time *</span>
            <input type="time" value={form.start_time} onChange={(e) => update('start_time', e.target.value)} required />
          </label>
          <label className="field">
            <span>End time *</span>
            <input type="time" value={form.end_time} onChange={(e) => update('end_time', e.target.value)} required />
          </label>
        </div>

        <label className="field checkbox-field">
          <input
            type="checkbox"
            checked={form.is_online}
            onChange={(e) => update('is_online', e.target.checked)}
          />
          <span>This is an online event</span>
        </label>

        <label className="field">
          <span>Venue {form.is_online ? '(or meeting link)' : '*'}</span>
          <input
            value={form.venue}
            onChange={(e) => update('venue', e.target.value)}
            required={!form.is_online}
            placeholder={form.is_online ? 'e.g. Zoom / Google Meet link' : 'e.g. Main Auditorium, Hyderabad'}
          />
        </label>

        <div className="form-row">
          <label className="field">
            <span>Organizer name</span>
            <input value={form.organizer_name} onChange={(e) => update('organizer_name', e.target.value)} />
          </label>
          <label className="field">
            <span>Organizer email</span>
            <input type="email" value={form.organizer_email} onChange={(e) => update('organizer_email', e.target.value)} />
          </label>
          <label className="field">
            <span>Organizer phone</span>
            <input type="tel" value={form.organizer_phone} onChange={(e) => update('organizer_phone', e.target.value)} />
          </label>
        </div>

        <label className="field">
          <span>Contact info (shown to visitors)</span>
          <textarea rows={2} value={form.contact_info} onChange={(e) => update('contact_info', e.target.value)} />
        </label>

        <div className="form-row">
          <label className="field">
            <span>Banner image</span>
            <input type="file" accept="image/*" onChange={(e) => setBanner(e.target.files?.[0] || null)} />
          </label>
          <label className="field">
            <span>Logo image</span>
            <input type="file" accept="image/*" onChange={(e) => setLogo(e.target.files?.[0] || null)} />
          </label>
        </div>

        <button className="btn btn-primary btn-block" type="submit" disabled={submitting}>
          {submitting ? 'Saving…' : isEdit ? 'Save changes' : 'Create event'}
        </button>
      </form>
    </div>
  );
}
