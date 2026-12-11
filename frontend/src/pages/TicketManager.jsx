// Ticket categories + event-level registration settings.
// Categories: add (name, quantity, description), edit quantity, delete.
// Settings (max registrations, registration start/end) are saved
// with PATCH /api/events/{id}/.
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api, { apiErrorMessage } from '../api';
import EventSubNav from '../components/EventSubNav';
import { EmptyState, Spinner } from '../components/ui';

export default function TicketManager() {
  const { id } = useParams();
  const [event, setEvent] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [newCat, setNewCat] = useState({ name: '', quantity: '', description: '' });
  const [settings, setSettings] = useState({ max_registrations: '', registration_start: '', registration_end: '' });

  useEffect(() => {
    Promise.all([api.get(`/events/${id}/`), api.get(`/events/${id}/ticket-categories/`)])
      .then(([eventRes, catsRes]) => {
        setEvent(eventRes.data);
        setCategories(catsRes.data);
        setSettings({
          max_registrations: eventRes.data.max_registrations ?? '',
          registration_start: eventRes.data.registration_start ?? '',
          registration_end: eventRes.data.registration_end ?? '',
        });
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load tickets.')))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleAddCategory(e) {
    e.preventDefault();
    setError('');
    try {
      const { data } = await api.post(`/events/${id}/ticket-categories/`, {
        name: newCat.name.trim(),
        quantity: Number(newCat.quantity),
        description: newCat.description.trim(),
      });
      setCategories((prev) => [...prev, data]);
      setNewCat({ name: '', quantity: '', description: '' });
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not add the ticket category.'));
    }
  }

  async function handleUpdateQuantity(cat, quantity) {
    try {
      const { data } = await api.put(`/events/${id}/ticket-categories/${cat.id}/`, {
        name: cat.name,
        quantity: Number(quantity),
        description: cat.description || '',
      });
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? data : c)));
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not update the quantity.'));
    }
  }

  async function handleDelete(cat) {
    if (!window.confirm(`Delete the ticket category “${cat.name}”?`)) return;
    try {
      await api.delete(`/events/${id}/ticket-categories/${cat.id}/`);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete the category.'));
    }
  }

  async function handleSaveSettings(e) {
    e.preventDefault();
    setError('');
    setNotice('');
    try {
      const payload = {
        max_registrations: settings.max_registrations === '' ? null : Number(settings.max_registrations),
        registration_start: settings.registration_start || null,
        registration_end: settings.registration_end || null,
      };
      const { data } = await api.patch(`/events/${id}/`, payload);
      setEvent(data);
      setNotice('Registration settings saved.');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not save settings.'));
    }
  }

  if (loading) return <Spinner label="Loading tickets…" />;
  if (error && !event) return <p className="alert alert-error">{error}</p>;

  return (
    <div>
      <EventSubNav eventId={id} eventName={event?.name} />
      <h1>Tickets &amp; registration settings</h1>

      {error && <p className="alert alert-error">{error}</p>}
      {notice && <p className="alert alert-success">{notice}</p>}

      {categories.length === 0 ? (
        <EmptyState title="No ticket categories yet" hint="Add one below — e.g. General, VIP or Student." />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Total seats</th>
                <th>Remaining</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {categories.map((cat) => (
                <tr key={cat.id}>
                  <td>
                    <strong>{cat.name}</strong>
                    {cat.description && <div className="muted">{cat.description}</div>}
                  </td>
                  <td>
                    <input
                      className="qty-input"
                      type="number"
                      min="0"
                      value={cat.quantity}
                      onChange={(e) =>
                        setCategories((prev) => prev.map((c) => (c.id === cat.id ? { ...c, quantity: e.target.value } : c)))
                      }
                      onBlur={(e) => handleUpdateQuantity(cat, e.target.value)}
                    />
                  </td>
                  <td>{cat.remaining ?? '—'}</td>
                  <td>{cat.is_sold_out ? <span className="badge badge-danger">Sold out</span> : <span className="badge badge-ok">Available</span>}</td>
                  <td>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(cat)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <form className="card form-card wide" onSubmit={handleAddCategory}>
        <h2 className="section-heading">Add ticket category</h2>
        <div className="form-row">
          <label className="field">
            <span>Name *</span>
            <input value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} required placeholder="General" />
          </label>
          <label className="field">
            <span>Quantity *</span>
            <input
              type="number"
              min="1"
              value={newCat.quantity}
              onChange={(e) => setNewCat({ ...newCat, quantity: e.target.value })}
              required
            />
          </label>
        </div>
        <label className="field">
          <span>Description</span>
          <input value={newCat.description} onChange={(e) => setNewCat({ ...newCat, description: e.target.value })} />
        </label>
        <button className="btn btn-primary" type="submit">
          + Add category
        </button>
      </form>

      <form className="card form-card wide" onSubmit={handleSaveSettings}>
        <h2 className="section-heading">Registration settings</h2>
        <div className="form-row">
          <label className="field">
            <span>Max registrations (blank = unlimited)</span>
            <input
              type="number"
              min="0"
              value={settings.max_registrations}
              onChange={(e) => setSettings({ ...settings, max_registrations: e.target.value })}
            />
          </label>
          <label className="field">
            <span>Registration opens</span>
            <input
              type="datetime-local"
              value={settings.registration_start}
              onChange={(e) => setSettings({ ...settings, registration_start: e.target.value })}
            />
          </label>
          <label className="field">
            <span>Registration closes</span>
            <input
              type="datetime-local"
              value={settings.registration_end}
              onChange={(e) => setSettings({ ...settings, registration_end: e.target.value })}
            />
          </label>
        </div>
        <button className="btn btn-primary" type="submit">
          Save settings
        </button>
      </form>
    </div>
  );
}
