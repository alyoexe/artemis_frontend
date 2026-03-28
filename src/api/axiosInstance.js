import axios from 'axios';

// baseURL should be configured in .env as VITE_API_URL
// Fallback is provided for local dev stability
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000/api/',
  timeout: 10000, // 10s timeout for industrial network stability
});

const getRefreshUrl = () => {
  const base = api.defaults.baseURL || 'http://localhost:8000/api/';
  return new URL('auth/token/refresh/', base.endsWith('/') ? base : `${base}/`).toString();
};

const clearSession = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');
  localStorage.removeItem('user');
};

// Injection interceptor for JWT
api.interceptors.request.use(config => {
  const token = localStorage.getItem('access_token') || localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, error => {
  return Promise.reject(error);
});

// Global error handler for 401s with refresh retry.
api.interceptors.response.use(
  response => response,
  async error => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest?._retry) {
      const refresh = localStorage.getItem('refresh_token');
      if (!refresh) {
        clearSession();
        window.location.href = '/login';
        return Promise.reject(error);
      }

      try {
        originalRequest._retry = true;
        const refreshResponse = await axios.post(
          getRefreshUrl(),
          { refresh }
        );

        const nextAccess = refreshResponse.data.access;
        localStorage.setItem('access_token', nextAccess);
        localStorage.setItem('token', nextAccess);
        originalRequest.headers.Authorization = `Bearer ${nextAccess}`;
        return api(originalRequest);
      } catch (refreshError) {
        console.warn('Session refresh failed. Clearing local state...');
        clearSession();
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export default api;
