import axios from 'axios';

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api');

// Create axios instance
const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true, // Send cookies
  timeout: 30000, // 30s timeout for long requests (e.g. email sending)
});

// -------------------------------
// REQUEST INTERCEPTOR
// -------------------------------
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('accessToken');

    // Attach token if exists
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// -------------------------------
// RESPONSE INTERCEPTOR
// -------------------------------
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const originalRequest = error.config;

    // Handle unauthorized errors
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh-token')
    ) {
      originalRequest._retry = true;

      try {
        const localRefreshToken = localStorage.getItem('refreshToken');

        // Request new access token
        const refreshRes = await axios.post(
          `${API_BASE}/auth/refresh-token`,
          { refreshToken: localRefreshToken },
          {
            withCredentials: true,
          }
        );

        const { accessToken, refreshToken: newRefreshToken } = refreshRes.data;

        // Save new tokens
        localStorage.setItem('accessToken', accessToken);
        if (newRefreshToken) {
          localStorage.setItem('refreshToken', newRefreshToken);
        }

        // Update headers
        api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
        originalRequest.headers['Authorization'] = `Bearer ${accessToken}`;

        // Retry original request
        return api(originalRequest);

      } catch (refreshError) {
        // Clear storage on refresh failure
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');

        // Prevent infinite redirect loop
        if (window.location.pathname !== '/') {
          window.location.href = '/';
        }

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);

export const fetcher = (url) => api.get(url).then(res => res.data);

export default api;