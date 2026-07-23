// // src/api.js
// import axios from 'axios';

// const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
// console.log('API Base URL:', API_BASE);

// // ✅ FIXED: Axios configuration with credentials
// const api = axios.create({
//   baseURL: API_BASE,
//   withCredentials: true, // ✅ CRUCIAL: This sends cookies
//   timeout: 10000,
// });

// // Request interceptor to add auth token if available
// api.interceptors.request.use(
//   (config) => {
//     const token = localStorage.getItem('accessToken');
//     if (token) {
//       config.headers['Authorization'] = `Bearer ${token}`;
//     }
//     return config;
//   },
//   (error) => {
//     return Promise.reject(error);
//   }
// );

// // Response interceptor
// api.interceptors.response.use(
//   (response) => response,
//   async (error) => {
//     const originalRequest = error.config;
    
//     if (error.response?.status === 401 && !originalRequest._retry) {
//       originalRequest._retry = true;
//       try {
//         console.log('🔄 Interceptor: Attempting token refresh...');
//         const refreshRes = await axios.post(`${API_BASE}/auth/refresh-token`, {}, { 
//           withCredentials: true 
//         });
//         const { accessToken } = refreshRes.data;
        
//         localStorage.setItem('accessToken', accessToken);
//         api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;
//         originalRequest.headers['Authorization'] = `Bearer ${accessToken}`;
        
//         return api(originalRequest);
//       } catch (err) {
//         console.log('❌ Interceptor: Token refresh failed');
//         // If refresh fails, clear everything and redirect to login
//         localStorage.removeItem('accessToken');
//         window.location.href = '/login';
//         return Promise.reject(err);
//       }
//     }
//     return Promise.reject(error);
//   }
// );

// export default api;




// src/api.js

import axios from 'axios';

const API_BASE =
  import.meta.env.VITE_API_BASE_URL ||
  'http://localhost:5000/api';

console.log('✅ API Base URL:', API_BASE);

// Create axios instance
const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true, // Send cookies
  timeout: 30000, // Increased to 30s to allow email sending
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

    console.log('❌ API Error:', error.response?.status);
    console.log('📌 Request URL:', originalRequest?.url);

    // Handle unauthorized errors
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url.includes('/auth/refresh-token')
    ) {
      originalRequest._retry = true;

      try {
        console.log('🔄 Attempting token refresh...');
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

        console.log('✅ Token refreshed successfully');

        // Save new tokens
        localStorage.setItem('accessToken', accessToken);
        if (newRefreshToken) {
          localStorage.setItem('refreshToken', newRefreshToken);
        }

        // Update headers
        api.defaults.headers.common[
          'Authorization'
        ] = `Bearer ${accessToken}`;

        originalRequest.headers[
          'Authorization'
        ] = `Bearer ${accessToken}`;

        // Retry original request
        return api(originalRequest);

      } catch (refreshError) {
        console.log('❌ Refresh token failed');

        // Clear storage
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