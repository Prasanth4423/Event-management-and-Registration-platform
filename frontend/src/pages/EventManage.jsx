// Event management: stats, participant table with search + filters,
// CSV export, and lifecycle actions (publish / unpublish / close /
// delete) plus links to edit details, landing page, form and tickets.
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { apiErrorMessage } from '../api';
import EventSubNav from '../components/EventSubNav';
import { EmptyState, Spinner } from '../components/ui';

export default function EventManage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [event, setEvent] = useState(null);
  const [categories, setCategories] = useState([]);
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [exporting, setExporting] = useState(false);

  const loadRegistrations = useCallback(() => {
    const params = {};
    if (search.trim()) params.search = search.trim();
    if (categoryFilter) params.category = categoryFilter;
    if (dateFilter) params.date = dateFilter;
    return api
      .get(`/events/${id}/registrations/`, { params })
      .then((res) => setRegistrations(res.data));
  }, [id, search, categoryFilter, dateFilter]);

  useEffect(() => {
    Promise.all([
      api.get(`/events/${id}/`),
      api.get(`/events/${id}/ticket-categories/`),
    ])
      .then(([eventRes, catsRes]) => {
        setEvent(eventRes.data);
        setCategories(catsRes.data);
      })
      .catch((err) => setError(apiErrorMessage(err, 'Could not load the event.')))
      .finally(() => setLoading(false));
  }, [id]);

  // Reload registrations whenever a filter changes (debounced lightly
  // by the effect timing — each keystroke triggers a fresh fetch).
  useEffect(() => {
    if (!event) return;
    loadRegistrations().catch((err) =>
      setError(apiErrorMessage(err, 'Could not load registrations.'))
    );
  }, [event, loadRegistrations]);

  async function handleAction(action) {
    setError('');
    setNotice('');
    try {
      const { data } = await api.post(`/events/${id}/${action}/`);
      setEvent(data);
      setNotice(`Event ${action === 'close' ? 'registrations closed' : action + 'ed'}.`);
    } catch (err) {
      setError(apiErrorMessage(err, `Could not ${action} the event.`));
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete “${event?.name}” permanently? This cannot be undone.`)) return;
    try {
      await api.delete(`/events/${id}/`);
      navigate('/dashboard');
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not delete the event.'));
    }
  }

  async function handleExport() {
    setExporting(true);
    try {
      // Ask for a blob so the CSV can be saved as a file.
      const res = await api.get(`/events/${id}/registrations/export/`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${event?.slug || 'event'}-registrations.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(apiErrorMessage(err, 'Could not export the CSV.'));
    } finally {
      setExporting(false);
    }
  }

  if (loading) return <Spinner label="Loading event…" />;
  if (error && !event) return <p className="alert alert-error">{error}</p>;
  if (!event) return null;

  // Per-category counts, computed from the loaded registrations.
  // NOTE: the registrations endpoint returns ticket_category as an id
  // plus a ticket_category_name string — count/display by the name.
  const categoryName = (r) => r.ticket_category_name || r.ticket_category;
  const perCategory = {};
  registrations.forEach((r) => {
    const name = categoryName(r);
    perCategory[name] = (perCategory[name] || 0) + 1;
  });
  const totalSeats = categories.reduce((sum, c) => sum + Number(c.quantity || 0), 0);
  const totalRemaining = categories.reduce((sum, c) => sum + Number(c.remaining ?? 0), 0);

  return (
    <div>
      <EventSubNav eventId={id} eventName={event.name} />

      <div className="page-head">
        <div>
          <h1>{event.name}</h1>
          <p className="muted">
            {event.date} · {event.start_time}–{event.end_time} · {event.is_online ? 'Online' : event.venue} ·{' '}
            <span className="badge">{event.status}</span>
          </p>
        </div>
        <Link to={`/event/${event.slug}`} className="btn btn-ghost" target="_blank" rel="noreferrer">
          View public page
        </Link>
      </div>

      {error && <p className="alert alert-error">{error}</p>}
      {notice && <p className="alert alert-success">{notice}</p>}

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-value">{event.registrations_count ?? registrations.length}</span>
          <span className="stat-label">Total registrations</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{totalRemaining}</span>
          <span className="stat-label">Seats remaining (of {totalSeats})</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{categories.length}</span>
          <span className="stat-label">Ticket categories</span>
        </div>
      </div>

      <h2 className="section-heading">Registrations by category</h2>
      {categories.length === 0 ? (
        <EmptyState title="No ticket categories yet" hint="Add categories on the Tickets page." />
      ) : (
        <ul className="simple-list">
          {categories.map((c) => (
            <li key={c.id}>
              <strong>{c.name}</strong>
              <span className="muted">
                {perCategory[c.name] || 0} registered · {c.remaining ?? '—'} remaining
              </span>
            </li>
          ))}
        </ul>
      )}

      <h2 className="section-heading">Participants</h2>
      <div className="filters">
        <input
          type="search"
          placeholder="Search name, email or phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />
        <button className="btn btn-ghost" onClick={handleExport} disabled={exporting}>
          {exporting ? 'Exporting…' : 'Export CSV'}
        </button>
      </div>

      {registrations.length === 0 ? (
        <EmptyState title="No registrations found" hint="Try clearing the search or filters." />
      ) : (
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Registration ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Ticket</th>
                <th>Registered</th>
              </tr>
            </thead>
            <tbody>
              {registrations.map((r) => (
                <tr key={r.id}>
                  <td>{r.registration_id}</td>
                  <td>{r.full_name}</td>
                  <td>{r.email}</td>
                  <td>{r.phone}</td>
                  <td>{r.ticket_category_name || r.ticket_category}</td>
                  <td>{new Date(r.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <h2 className="section-heading">Actions</h2>
      <div className="action-row">
        <Link to={`/events/${id}/edit`} className="btn btn-ghost">Edit details</Link>
        <Link to={`/events/${id}/builder`} className="btn btn-ghost">Edit landing page</Link>
        <Link to={`/events/${id}/form`} className="btn btn-ghost">Edit form</Link>
        <Link to={`/events/${id}/tickets`} className="btn btn-ghost">Edit tickets</Link>
        {event.status === 'published' ? (
          <button className="btn btn-ghost" onClick={() => handleAction('unpublish')}>Unpublish</button>
        ) : (
          <button className="btn btn-primary" onClick={() => handleAction('publish')}>Publish</button>
        )}
        <button className="btn btn-ghost" onClick={() => handleAction('close')}>Close registrations</button>
        <button className="btn btn-danger" onClick={handleDelete}>Delete event</button>
      </div>
    </div>
  );
}
