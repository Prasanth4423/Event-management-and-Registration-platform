// Route table for the whole app.
// Public: / (home), /login, /register, /event/:slug
// Protected (login required): /dashboard, /events/new, /events/:id/*
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Dashboard from './pages/Dashboard';
import EventBuilder from './pages/EventBuilder';
import EventCreate from './pages/EventCreate';
import EventManage from './pages/EventManage';
import FormBuilder from './pages/FormBuilder';
import Home from './pages/Home';
import Login from './pages/Login';
import PublicEvent from './pages/PublicEvent';
import Register from './pages/Register';
import TicketManager from './pages/TicketManager';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/event/:slug" element={<PublicEvent />} />

            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/new"
              element={
                <ProtectedRoute>
                  <EventCreate />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:id/edit"
              element={
                <ProtectedRoute>
                  <EventCreate />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:id/builder"
              element={
                <ProtectedRoute>
                  <EventBuilder />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:id/form"
              element={
                <ProtectedRoute>
                  <FormBuilder />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:id/tickets"
              element={
                <ProtectedRoute>
                  <TicketManager />
                </ProtectedRoute>
              }
            />
            <Route
              path="/events/:id/manage"
              element={
                <ProtectedRoute>
                  <EventManage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<p className="alert alert-error">Page not found.</p>} />
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
