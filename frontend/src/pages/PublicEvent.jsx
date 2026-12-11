// PUBLIC event landing page (no login needed).
// Renders the event header, landing-page sections, ticket categories
// and a registration form built dynamically from the form_fields
// returned by GET /api/public/events/{slug}/.
// On success shows a confirmation screen with the registration_id.
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { apiErrorMessage } from '../api';
import LandingPreview, { fontFamilyCss } from '../components/LandingPreview';
import { Spinner } from '../components/ui';

function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr + 'T00:00:00').toLocaleDateString(undefined, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

// Render the right input for a form field type.
function FieldInput({ field, value, onChange }) {
  const common = {
    value: value ?? '',
    onChange: (e) => onChange(e.target.value),
    required: field.required,
  };

  switch (field.field_type) {
    case 'long_text':
      return <textarea rows={3} {...common} />;
    case 'dropdown':
      return (
        <select {...common}>
          <option value="">Select…</option>
          {(field.options || []).map((opt) => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      );
    case 'radio':
      return (
        <div className="radio-group">
          {(field.options || []).map((opt) => (
            <label key={opt} className="radio-option">
              <input
                type="radio"
                name={`field-${field.id}`}
                value={opt}
                checked={value === opt}
                onChange={() => onChange(opt)}
                required={field.required}
              />
              {opt}
            </label>
          ))}
        </div>
      );
    case 'checkbox':
      return (
        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={Boolean(value)}
            onChange={(e) => onChange(e.target.checked)}
            required={field.required}
          />
          <span>{field.label}</span>
        </label>
      );
    case 'email':
      return <input type="email" {...common} />;
    case 'phone':
      return <input type="tel" {...common} />;
    case 'number':
      return <input type="number" {...common} />;
    case 'date':
      return <input type="date" {...common} />;
    default:
      return <input type="text" {...common} />;
  }
}

export default function PublicEvent() {
  const { slug } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Registration form state.
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [ticketCategory, setTicketCategory] = useState('');
  const [answers, setAnswers] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  useEffect(() => {
    api
      .get(`/public/events/${slug}/`)
      .then((res) => {
        setData(res.data);
        // Pre-select the first available ticket category.
        const available = (res.data.ticket_categories || []).find((c) => !c.is_sold_out);
        if (available) setTicketCategory(String(available.id));
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load this event.')))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <Spinner label="Loading event…" />;
  if (error) return <p className="alert alert-error">{error}</p>;
  if (!data) return null;

  const { event, landing_page, form_fields, ticket_categories } = data;
  // Custom fields are the non-default ones; full name/email/phone
  // are always collected as their own inputs.
  const customFields = (form_fields || []).filter((f) => !f.is_default);

  function validate() {
    if (!fullName.trim()) return 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Please enter a valid email address.';
    if (!/^[+\d][\d\s-]{7,}$/.test(phone.trim())) return 'Please enter a valid phone number.';
    if (!ticketCategory) return 'Please choose a ticket category.';
    for (const field of customFields) {
      if (field.required && (answers[field.id] === undefined || answers[field.id] === '' || answers[field.id] === false)) {
        return `“${field.label}” is required.`;
      }
      if (field.field_type === 'email' && answers[field.id] && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(answers[field.id])) {
        return `“${field.label}” must be a valid email address.`;
      }
    }
    return '';
  }

  async function handleRegister(e) {
  e.preventDefault();
  const problem = validate();
  if (problem) {
    setFormError(problem);
    return;
  }
  setFormError('');
  setSubmitting(true);
  try {
    // The API stores answers keyed by field label; the form state
    // keys them by field id, so remap before sending.
    const answersByLabel = {};
    for (const field of customFields) {
      if (answers[field.id] !== undefined) {
        answersByLabel[field.label] = answers[field.id];
      }
    }
    const { data: result } = await api.post(`/public/events/${slug}/register/`, {
      full_name: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      ticket_category: Number(ticketCategory),
      answers: answersByLabel,
    });
    setConfirmation(result);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  } catch (err) {
    setFormError(apiErrorMessage(err, 'Registration failed. Please try again.'));
  } finally {
    setSubmitting(false);
  }
}

  // --- Confirmation screen after a successful registration ---
  if (confirmation) {
    return (
      <div className="card confirmation-card">
        <h1>🎉 You’re registered!</h1>
        <p>
          Thank you, <strong>{confirmation.full_name}</strong> — your spot at{' '}
          <strong>{confirmation.event_name}</strong> is confirmed.
        </p>
        <dl className="confirmation-details">
          <div>
            <dt>Registration ID</dt>
            <dd>{confirmation.registration_id}</dd>
          </div>
          <div>
            <dt>Ticket</dt>
            <dd>{confirmation.ticket_category}</dd>
          </div>
          <div>
            <dt>Email</dt>
            <dd>{confirmation.email}</dd>
          </div>
          <div>
            <dt>Date</dt>
            <dd>{formatDate(event.date)}</dd>
          </div>
        </dl>
        <p className="muted">Keep your registration ID safe — you may need it at check-in.</p>
        <Link to="/" className="btn btn-primary">
          Browse more events
        </Link>
      </div>
    );
  }

  const pageStyle = landing_page
    ? { fontFamily: fontFamilyCss(landing_page.font_family) }
    : {};

  return (
    <div className="public-event" style={pageStyle}>
      {event.banner && (
        <img src={event.banner} alt={`${event.name} banner`} className="public-banner" />
      )}
      <div className="public-header">
        {event.logo && <img src={event.logo} alt="Event logo" className="public-logo" />}
        <span className="badge">{event.category}</span>
        <h1>{event.name}</h1>
        <p className="public-meta">
          {formatDate(event.date)}
          {event.start_time && ` · ${event.start_time}${event.end_time ? ` – ${event.end_time}` : ''}`}
        </p>
        <p className="public-meta">{event.is_online ? 'Online event' : event.venue}</p>
        {event.organizer_name && <p className="muted">Organised by {event.organizer_name}</p>}
        {event.contact_info && <p className="muted">{event.contact_info}</p>}
      </div>

      <LandingPreview landingPage={landing_page} />

      <div className="card form-card wide">
        <h2 className="section-heading">Tickets</h2>
        {(ticket_categories || []).length === 0 ? (
          <p className="muted">No ticket categories listed for this event.</p>
        ) : (
          <ul className="simple-list">
            {ticket_categories.map((cat) => (
              <li key={cat.id}>
                <strong>{cat.name}</strong>
                {cat.description && <span className="muted"> — {cat.description}</span>}
                <span className="muted">
                  {cat.is_sold_out ? ' · Sold out' : ` · ${cat.remaining} of ${cat.quantity} left`}
                </span>
              </li>
            ))}
          </ul>
        )}

        {data.registration_open ? (
          <form onSubmit={handleRegister}>
            <h2 className="section-heading">Register</h2>
            {formError && <p className="alert alert-error">{formError}</p>}

            <label className="field">
              <span>Full name *</span>
              <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
            </label>
            <label className="field">
              <span>Email *</span>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label className="field">
              <span>Phone *</span>
              <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required />
            </label>

            <label className="field">
              <span>Ticket category *</span>
              <select value={ticketCategory} onChange={(e) => setTicketCategory(e.target.value)} required>
                <option value="">Select a ticket…</option>
                {ticket_categories.map((cat) => (
                  <option key={cat.id} value={cat.id} disabled={cat.is_sold_out}>
                    {cat.name} {cat.is_sold_out ? '(sold out)' : `(${cat.remaining} left)`}
                  </option>
                ))}
              </select>
            </label>

            {customFields.map((field) => (
              <label key={field.id} className="field">
                <span>
                  {field.label}
                  {field.required ? ' *' : ''}
                </span>
                <FieldInput
                  field={field}
                  value={answers[field.id]}
                  onChange={(value) => setAnswers((prev) => ({ ...prev, [field.id]: value }))}
                />
              </label>
            ))}

            <button className="btn btn-primary btn-block" type="submit" disabled={submitting}>
              {submitting ? 'Registering…' : 'Register now'}
            </button>
          </form>
        ) : (
          <p className="alert alert-error">
            Registration is closed. {data.registration_closed_reason || 'This event is no longer accepting registrations.'}
          </p>
        )}
      </div>
    </div>
  );
}
