// Organiser dashboard: stat cards, upcoming/past events,
// recent registrations, and a big Create Event button.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { apiErrorMessage } from '../api';
import { EmptyState, Spinner } from '../components/ui';

function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr + 'T00:00:00').toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard/')
      .then((res) => setData(res.data))
      .catch((err) => setError(apiErrorMessage(err, 'Could not load the dashboard.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner label="Loading dashboard…" />;
  if (error) return <p className="alert alert-error">{error}</p>;
  if (!data) return null;

  return (
    <div>
      <div className="page-head">
        <h1>Dashboard</h1>
        <Link to="/events/new" className="btn btn-primary">
          + Create Event
        </Link>
      </div>

      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-value">{data.total_events}</span>
          <span className="stat-label">Total events</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{data.active_events}</span>
          <span className="stat-label">Active events</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{data.total_registrations}</span>
          <span className="stat-label">Total registrations</span>
        </div>
      </div>

      <div className="two-col">
        <section>
          <h2 className="section-heading">Upcoming events</h2>
          {data.upcoming_events?.length === 0 ? (
            <EmptyState title="No upcoming events" hint="Create your first event to get started." />
          ) : (
            <ul className="simple-list">
              {data.upcoming_events.map((ev) => (
                <li key={ev.id}>
                  <Link to={`/events/${ev.id}/manage`}>{ev.name}</Link>
                  <span className="muted">
                    {formatDate(ev.date)} · {ev.registrations_count} registrations · {ev.status}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <h2 className="section-heading">Past events</h2>
          {data.past_events?.length === 0 ? (
            <EmptyState title="No past events yet" />
          ) : (
            <ul className="simple-list">
              {data.past_events.map((ev) => (
                <li key={ev.id}>
                  <Link to={`/events/${ev.id}/manage`}>{ev.name}</Link>
                  <span className="muted">
                    {formatDate(ev.date)} · {ev.registrations_count} registrations
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section>
          <h2 className="section-heading">Recent registrations</h2>
          {data.recent_registrations?.length === 0 ? (
            <EmptyState title="No registrations yet" hint="Registrations will show up here as people sign up." />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Event</th>
                    <th>Ticket</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_registrations.map((r) => (
                    <tr key={r.id}>
                      <td>{r.full_name}</td>
                      <td>{r.event_name}</td>
                      <td>{r.ticket_category}</td>
                      <td>{new Date(r.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
