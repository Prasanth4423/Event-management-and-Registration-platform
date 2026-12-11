// Sub-navigation shown on the per-event organiser pages
// (builder / form / tickets / manage) so the user can jump between them.
import { NavLink } from 'react-router-dom';

export default function EventSubNav({ eventId, eventName }) {
  const base = `/events/${eventId}`;
  return (
    <div className="event-subnav-wrap">
      {eventName && <h2 className="event-subnav-title">{eventName}</h2>}
      <nav className="event-subnav">
        <NavLink to={`${base}/manage`}>Manage</NavLink>
        <NavLink to={`${base}/builder`}>Landing Page</NavLink>
        <NavLink to={`${base}/form`}>Registration Form</NavLink>
        <NavLink to={`${base}/tickets`}>Tickets</NavLink>
      </nav>
    </div>
  );
}
