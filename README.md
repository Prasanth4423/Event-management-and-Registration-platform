# Event Management & Registration Platform

A full-stack web app where organizations sign up, create events, publish a
public landing page for each event, collect registrations, and manage
everything from a dashboard. All registrations are free — no payment gateway.


**Demo video:** https://youtu.be/9FANMrOSgFM



## Quick start

You need Python 3.12+, Node.js 18+, and PostgreSQL 16 running locally.
No Docker anywhere in this project.

```bash
# 1. Database (one-time): create a database called event_platform
#    Windows: use pgAdmin — right-click Databases → Create → Database,
#    name it event_platform.
#    Ubuntu: sudo -u postgres psql -c "CREATE DATABASE event_platform;"

# 2. Backend (port 8000)
cd backend
python -m venv ../.venv
../.venv/Scripts/activate        # Windows
# source ../.venv/bin/activate  # macOS / Linux
pip install -r requirements.txt
copy .env.example .env           # Windows — then put your DB password in .env
# cp .env.example .env          # macOS / Linux
python manage.py migrate
python manage.py seed_demo       # demo org + sample published event
python manage.py runserver       # http://127.0.0.1:8000

# 3. Frontend (port 5173) — open a second terminal
cd frontend
npm install
npm run dev                      # http://localhost:5173
```

Open http://localhost:5173 and log in with the demo account below, or go
straight to the public sample event at
http://localhost:5173/event/techfest-2027.

## Test credentials

| Account | Email | Password |
|---|---|---|
| Demo organization | `demo@techfest.io` | `Demo@1234` |

`seed_demo` creates a published sample event, **TechFest 2027**, with three
ticket categories (General 100 / Student 50 / VIP 10 seats) and three sample
registrations.

## What it does

1. **Organization registration & login** — an organization signs up (name,
   email, phone, password, logo, description) and gets its own dashboard.
   Each organization can see and manage only its own events and
   registrations; this is enforced on the server, not just hidden in the UI.
2. **Dashboard** — total events, active events, total registrations,
   upcoming and past events, recent registrations, and a quick action to
   create a new event.
3. **Event creation** — name, description, category, date, start/end time,
   venue/location, online or offline, organizer details, contact info,
   banner and logo upload.
4. **Landing page builder** (the most important module) — build the event
   page without writing code: two templates (Modern, Classic), custom
   colours and fonts, sections (About, Schedule, Speakers/Guests, Sponsors,
   Venue, FAQs, Contact) that can be added, removed and reordered with
   up/down buttons, custom banners and images, and a preview before
   publishing.
5. **Registration form builder** — choose what to collect from participants
   (full name, email, phone, college, course, year, company, designation,
   age, gender, address, and custom fields). Field types: short text, long
   text, email, phone, number, dropdown, radio, checkbox, date. Mark each
   field mandatory or optional, with custom options for dropdown/radio/
   checkbox. The form appears automatically on the event's public page.
6. **Ticket categories & capacity** — multiple free categories per event
   (e.g. General / Student / VIP), quantity per category, a maximum
   registration limit per event, and a registration start/end window.
   Remaining seats show on the public page; registrations stop
   automatically when seats run out or the window passes.
7. **Publishing & public link** — each event gets a unique, readable public
   URL like `/event/techfest-2027`. Anyone can open it without logging in,
   view the landing page, fill the form, pick a ticket category and
   register. The organizer can publish, unpublish or close registrations.
8. **Participant registration** — every submitted field is saved, each
   registration gets a unique ID (`REG-XXXXXXXX`), the ticket category is
   stored, and the visitor sees a confirmation page (a confirmation email
   is printed to the backend log in the dev setup).
9. **Event management dashboard** — per-event stats, registrations per
   ticket category, seats remaining, participant search by name/email/phone,
   filter by ticket category and date, CSV export, and event actions
   (edit details, edit landing page, edit tickets, close registrations,
   publish/unpublish, delete/cancel).

## Tech stack (and why)

| Layer | Choice | Version | Reason |
|---|---|---|---|
| Backend | Django + Django REST Framework | Django 6.1.4, DRF 3.18.3 | The candidate's strongest stack. DRF gives clean JSON APIs; Django's ORM and auth handle the security rules (hashed passwords, per-org access control) with little custom code. |
| Frontend | React + Vite | React 19.3.1, Vite 8.4.0, react-router-dom 7.18.7, axios 1.22 | Component-based UI fits the landing-page and form builders (reusable section and field components); Vite gives fast dev feedback. Plain CSS, no UI framework, so the code stays easy to explain in the interview. |
| Database | PostgreSQL 16 | `psycopg[binary]` 3.2.10 | The brief allows any relational database. PostgreSQL is a proper relational database with native `JSONField` support — landing-page sections, form-field options and registration answers are all stored as JSON, and PostgreSQL handles that natively. Free, works directly with Django's ORM (no Docker needed), and is the database most Django production setups use. |
| Auth | DRF Token Authentication | — | Simple to explain: one token per organization, sent as `Authorization: Token <token>`. |
| Email | Django console backend (dev) | — | No real credentials needed; confirmation emails print to the server log. Swap `EMAIL_BACKEND` in settings for SMTP/Resend in production. |
| File storage | Local (`backend/media/`) | Pillow 13.0.0 | Banner/logo uploads stored on disk; the brief explicitly allows local storage. |

## Project structure

```
event-platform/
├── backend/                  # Django project
│   ├── config/               # settings, root urls, wsgi
│   ├── accounts/             # Organization (custom user, email login)
│   ├── events/               # Event, LandingPage, FormField, TicketCategory, Registration
│   │   └── management/commands/seed_demo.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/                 # React + Vite app
│   └── src/
│       ├── api.js            # axios client + auth header handling
│       ├── auth/AuthContext.jsx
│       ├── components/       # Layout, ProtectedRoute, EventSubNav, LandingPreview, ui
│       └── pages/            # Home, Login, Register, Dashboard, EventCreate,
│                             # EventBuilder, FormBuilder, TicketManager,
│                             # EventManage, PublicEvent
└── README.md
```

## Configuration

Copy `backend/.env.example` to `backend/.env` and fill in your values.
Never commit a real `.env` — it is git-ignored; only `.env.example` is
in the repo.

```
# Django
SECRET_KEY=change-me-to-a-long-random-string
DEBUG=True
ALLOWED_HOSTS=localhost,127.0.0.1

# Database (PostgreSQL)
DB_NAME=event_platform
DB_USER=postgres
DB_PASSWORD=yourpassword
DB_HOST=localhost
DB_PORT=5432

# Email (console backend prints emails; no SMTP needed in dev)
DEFAULT_FROM_EMAIL=noreply@eventplatform.local
```

The frontend talks to the backend at `http://localhost:8000/api`
(`API_BASE` in `frontend/src/api.js`). The backend must be running first.

## API overview

Base URL: `http://localhost:8000/api`. Authenticated endpoints need the
header `Authorization: Token <token>`.

| Method & path | What it does |
|---|---|
| POST `/auth/register/` | Register an organization → returns token + org |
| POST `/auth/login/` | Log in → token + org |
| POST `/auth/logout/` | Delete the token |
| GET `/auth/me/` | Current organization |
| GET `/dashboard/` | Org stats, upcoming/past events, recent registrations |
| GET/POST `/events/` | List own events / create an event (multipart for banner/logo) |
| GET/PUT/PATCH/DELETE `/events/{id}/` | Event detail, edit, delete (own events only) |
| POST `/events/{id}/publish/` `/unpublish/` `/close/` `/cancel/` | Change event status |
| GET/PUT `/events/{id}/landing-page/` | Landing page template, colours, font, sections |
| GET/POST `/events/{id}/form-fields/` (+ PUT/DELETE `/{field_id}/`) | Registration form builder |
| GET/POST `/events/{id}/ticket-categories/` (+ PUT/DELETE `/{cat_id}/`) | Ticket categories (with `remaining`) |
| GET `/events/{id}/registrations/?search=&category=&date=` | Participants, with search/filter |
| GET `/events/{id}/registrations/export/` | Participants as CSV |
| GET `/public/events/` | Published events (public) |
| GET `/public/events/{slug}/` | Public landing page data + form + tickets |
| POST `/public/events/{slug}/register/` | Visitor registration (no login) |

## Database schema

```
Organization (custom user)          Event
  id PK                               id PK
  email UNIQUE (login)                organization_id FK → Organization
  password (hashed)                   name, slug UNIQUE, description
  org_name                            category, date, start_time, end_time
  phone, description, logo            venue, is_online
                                      organizer_name/email/phone, contact_info
  LandingPage (1-to-1 with Event)     banner, logo
  ─────────────────────────────       status (draft/published/closed/cancelled)
  id PK                               registration_start/end, max_registrations
  event_id FK UNIQUE → Event          created_at, updated_at
  template (modern/classic)
  primary_color, secondary_color,     FormField
  font_family                           id PK
  sections (JSON list)                  event_id FK → Event
                                        label, field_type, required,
  TicketCategory                        options (JSON), order, is_default
  ──────────────
  id PK                               Registration
  event_id FK → Event                   id PK
  name, quantity, description           event_id FK → Event
                                        ticket_category_id FK → TicketCategory
  Registration answers are stored as    (SET_NULL)
  JSON so any form shape works;          registration_id UNIQUE (REG-XXXXXXXX)
  full_name/email/phone are also         full_name, email, phone
  stored as columns so the dashboard     answers (JSON: label → value)
  can search and filter them.            created_at
```

ER diagram (text):

```
Organization 1───* Event 1───1 LandingPage
                  │ 1
                  ├───* FormField
                  ├───* TicketCategory 1───* Registration
                  └───* Registration
```

## Security & data handling

- Passwords are hashed by Django (`set_password` / PBKDF2) — never stored
  or returned in plain text.
- **Server-side access control:** every org-scoped endpoint filters by
  `request.user`; requesting another org's event returns 404 (existence is
  never leaked). The frontend hiding things is not relied on.
- Registration capacity is enforced inside an atomic transaction with a
  row lock (`select_for_update`), so two simultaneous registrations cannot
  oversell a category.
- Validation runs on the server for every write (required fields, email/phone
  formats, end time after start time, registration window, sold-out and
  max-registrations limits) and in the browser for fast feedback.
- No secrets are committed: `.env` is git-ignored; only `.env.example`
  (placeholder values) is in the repo.

## Features completed / skipped

**Core modules 1–9 — all done and verified end to end:** org registration
& login, dashboard, event creation (incl. banner/logo upload), landing-page
builder (2 templates — Modern & Classic — section add/remove/reorder with
up/down buttons, colours, fonts, live preview), dynamic form builder (all 9
field types, mandatory/optional, custom options), ticket categories &
capacity (remaining seats shown publicly, auto-stop on sold out / past end
date / max registrations), publishing & public slug URLs, participant
registration (unique registration ID, confirmation page + console
confirmation email), event management dashboard (per-event stats,
per-category counts, search by name/email/phone, filter by category &
date, CSV export, edit/publish/unpublish/close/delete).

**Bonus items:**
- ✅ Two landing-page templates (Modern, Classic)
- ❌ Admin panel (module 10) — not built
- ❌ QR-code tickets — not built
- ❌ Registrations-over-time chart — not built
- ❌ Drag-and-drop builder — up/down buttons used instead
- ❌ File-upload form fields — not built
- ❌ Multiple event images / promotional video link — not built

**Known issues / limitations**
- Email uses the console backend: confirmation emails print to the backend
  server log instead of being delivered. Swap `EMAIL_BACKEND` for real SMTP.
- Uploads are stored locally under `backend/media/`; no CDN.
- Registration date filter matches the calendar date of `created_at`.
- Closed/cancelled/draft events return 404 on the public URL (by design —
  they are not publicly visible at all).

## Assumptions made

- All registrations are free; ticket categories only control who registers
  and how many (no payment flow, per the brief).
- A visitor must pick a ticket category to register.
- The three default form fields (Full Name, Email, Phone) are always present
  and cannot be deleted; organizers add extra fields around them.
- One login account = one organization (no multi-user teams per org).
- Event slugs are auto-generated from the event name and made unique
  (`techfest-2027`, `techfest-2027-2`, …).
- Dates/times are stored as entered (no timezone conversion); the demo data
  uses 2027 dates so the sample event stays upcoming.
- Email confirmation is dev-only (console backend) unless configured otherwise.

## Verified end to end 

With PostgreSQL 16 running locally, backend on :8000 and frontend on
:5173: migrations apply cleanly on PostgreSQL → demo login → dashboard
(1 event, 3 registrations) → public page lists the event → visitor
registration succeeds (got `REG-3B5B578F`, General seats drop 100 → 99)
→ CSV export includes the new registration → requesting a
non-existent/other org's event returns 404 → `npm run build` passes
clean. Note: `manage.py test` runs 0 tests — the two `tests.py` files
are empty Django stubs; verification above was done live against the
running server, as in the original build.
