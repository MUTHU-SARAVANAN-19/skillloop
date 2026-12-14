import axios from 'axios';

// One shared Axios instance for every API call.
// withCredentials: send the login cookie with each request.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  withCredentials: true,
});

// The server always answers { success, message, errors }. These helpers read it.
export function getErrorMessage(error) {
  return error.response?.data?.message || 'Could not reach the server. Please try again.';
}

// Turns [{ field: 'email', message: '...' }] into { email: '...' } for forms.
export function getFieldErrors(error) {
  const fieldErrors = {};
  for (const item of error.response?.data?.errors || []) {
    if (item.field && !fieldErrors[item.field]) fieldErrors[item.field] = item.message;
  }
  return fieldErrors;
}

export default api;
