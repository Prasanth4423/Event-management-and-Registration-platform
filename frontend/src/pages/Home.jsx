// Public home page: hero + cards for every published event.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { apiErrorMessage } from '../api';
import { EmptyState, Spinner } from '../components/ui';

function formatDate(dateStr) {
  if (!dateStr) return '';
  return new Date(dateStr + 'T00:00:00').toLocaleDateString(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function Home() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/public/events/')
      .then((res) => setEvents(res.data))
      .catch((err) => setError(apiErrorMessage(err, 'Could not load events.')))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <section className="hero">
        <h1>Discover events worth attending.</h1>
        <p>
          Browse published events, register in a minute, and get your ticket
          confirmation instantly.
        </p>
      </section>

      <h2 className="section-heading">Upcoming events</h2>

      {loading && <Spinner label="Loading events…" />}
      {error && <p className="alert alert-error">{error}</p>}

      {!loading && !error && events.length === 0 && (
        <EmptyState
          title="No events published yet"
          hint="Check back soon — organisers are adding new events all the time."
        />
      )}

      <div className="event-grid">
        {events.map((event) => (
          <article key={event.id} className="event-card">
            {event.banner ? (
              <img src={event.banner} alt={`${event.name} banner`} className="event-card-banner" />
            ) : (
              <div className="event-card-banner event-card-banner-placeholder">
                {event.category || 'Event'}
              </div>
            )}
            <div className="event-card-body">
              <span className="badge">{event.category}</span>
              <h3>{event.name}</h3>
              <p className="event-card-meta">
                {formatDate(event.date)} · {event.is_online ? 'Online' : event.venue}
              </p>
              {event.org_name && <p className="event-card-org">by {event.org_name}</p>}
              <Link to={`/event/${event.slug}`} className="btn btn-primary btn-sm">
                View &amp; Register
              </Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
