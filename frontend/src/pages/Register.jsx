// Organisation registration page. Client-side validation runs first
// (required fields, email format, password >= 8 chars); the server
// may still reject it and its message is shown.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { apiErrorMessage } from '../api';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    org_name: '',
    email: '',
    phone: '',
    password: '',
    description: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function update(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  function validate() {
    if (!form.org_name.trim() || !form.email.trim() || !form.phone.trim() || !form.password) {
      return 'Organisation name, email, phone and password are all required.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (form.password.length < 8) {
      return 'Password must be at least 8 characters long.';
    }
    return '';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await register({
        org_name: form.org_name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        description: form.description.trim(),
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err, 'Registration failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <form className="card form-card" onSubmit={handleSubmit}>
        <h1>Register your organisation</h1>
        <p className="form-sub">Create events, landing pages and registration forms.</p>

        {error && <p className="alert alert-error">{error}</p>}

        <label className="field">
          <span>Organisation name *</span>
          <input value={form.org_name} onChange={(e) => update('org_name', e.target.value)} required />
        </label>

        <label className="field">
          <span>Email *</span>
          <input type="email" value={form.email} onChange={(e) => update('email', e.target.value)} required />
        </label>

        <label className="field">
          <span>Phone *</span>
          <input type="tel" value={form.phone} onChange={(e) => update('phone', e.target.value)} required />
        </label>

        <label className="field">
          <span>Password * (min 8 characters)</span>
          <input
            type="password"
            value={form.password}
            onChange={(e) => update('password', e.target.value)}
            required
            autoComplete="new-password"
          />
        </label>

        <label className="field">
          <span>Description</span>
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
            placeholder="What does your organisation do?"
          />
        </label>

        <button className="btn btn-primary btn-block" type="submit" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>

        <p className="form-foot">
          Already registered? <Link to="/login">Login</Link>
        </p>
      </form>
    </div>
  );
}
