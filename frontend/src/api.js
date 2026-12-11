// Central API client for the Event Management platform.
// The backend contract lives at http://localhost:8000/api.
// Auth: after login we store the token in localStorage under 'token'
// and send it as `Authorization: Token <token>` on every request.
import axios from 'axios';

export const API_BASE = 'http://localhost:8000/api';

const api = axios.create({
  baseURL: API_BASE,
});

// Attach the stored token to every request (when present).
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
});

// A 401 means the token is missing/expired: clear it and send the
// user back to the login page (unless they are already there).
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('organization');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Pull a readable message out of a DRF error response.
export function apiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  const data = error?.response?.data;
  if (!data) return error?.message || fallback;
  if (typeof data === 'string') return data;
  if (data.detail) return data.detail;
  // DRF field errors look like {email: ["..."], password: ["..."]}
  const firstKey = Object.keys(data)[0];
  if (firstKey) {
    const value = data[firstKey];
    const text = Array.isArray(value) ? value[0] : value;
    return `${firstKey}: ${text}`;
  }
  return fallback;
}

export default api;
