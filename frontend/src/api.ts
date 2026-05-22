import axios from 'axios';

export const ADMIN_API_KEY = 'change-me';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000/api',
});

export function adminHeaders() {
  return {
    'x-admin-key': ADMIN_API_KEY,
  };
}
