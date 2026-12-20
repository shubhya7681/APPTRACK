import axios from 'axios';

const TOKEN_KEY = 'apptrack_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 10000,
});

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Lets the auth context react when any request comes back 401 (expired token).
let onUnauthorized = () => {};
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn;
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const isAuthCall = error.config?.url?.startsWith('/auth/login') || error.config?.url?.startsWith('/auth/register');
    if (status === 401 && !isAuthCall) onUnauthorized();
    return Promise.reject(normalizeError(error));
  }
);

// Every rejected request becomes { status, message, details } so pages handle errors one way.
export function normalizeError(error) {
  if (error.response) {
    const body = error.response.data?.error ?? {};
    return {
      status: error.response.status,
      message: body.message || `Request failed (${error.response.status})`,
      details: body.details,
    };
  }
  if (error.code === 'ECONNABORTED') {
    return { status: 0, message: 'The server took too long to respond. Please try again.' };
  }
  return { status: 0, message: 'Cannot reach the server. Check that the API is running.' };
}
