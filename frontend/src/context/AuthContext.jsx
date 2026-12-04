// // src/context/AuthContext.js
// import React, { createContext, useState, useContext, useEffect } from "react";
// import api from "../api";

// const AuthContext = createContext();

// export const AuthProvider = ({ children }) => {
//   const [auth, setAuth] = useState({ 
//     user: null, 
//     token: null,
//     loading: true
//   });

//   const login = async (email, password) => {
//     try {
//       console.log('🔐 Attempting login...');
//       const res = await api.post("/auth/login", { email, password });
//       const { staff, accessToken } = res.data;

//       // Set authorization header for future requests
//       api.defaults.headers.common["Authorization"] = `Bearer ${accessToken}`;
      
//       setAuth({ 
//         user: staff, 
//         token: accessToken, 
//         loading: false 
//       });
      
//       console.log('✅ Login successful for:', staff.email);
//       return staff;

//     } catch (error) {
//       console.error('❌ Login error:', error.response?.data || error.message);
//       setAuth(prev => ({ ...prev, loading: false }));
//       throw error;
//     }
//   };

//   const logout = async () => {
//     try {
//       await api.post("/auth/logout", {}, { withCredentials: true });
//     } catch (error) {
//       console.log('Logout error:', error);
//     } finally {
//       setAuth({ user: null, token: null, loading: false });
//       delete api.defaults.headers.common["Authorization"];
//       window.location.href = '/';
//     }
//   };

//   // Auto-login on page refresh
//   useEffect(() => {
//     const autoLogin = async () => {
//       try {
//         console.log('🔄 AuthContext: Attempting auto-login...');
        
//         const refreshRes = await api.post("/auth/refresh-token", {}, { 
//           withCredentials: true 
//         });
        
//         const { accessToken, staff } = refreshRes.data;
//         console.log('✅ AuthContext: Auto-login successful for:', staff.email);
        
//         api.defaults.headers.common["Authorization"] = `Bearer ${accessToken}`;
//         setAuth({ 
//           user: staff, 
//           token: accessToken, 
//           loading: false 
//         });
        
//       } catch (error) {
//         console.log('❌ AuthContext: Auto-login failed -', {
//           status: error.response?.status,
//           message: error.response?.data?.message,
//           error: error.message
//         });
        
//         // This is normal for first-time visitors or expired sessions
//         setAuth({ 
//           user: null, 
//           token: null, 
//           loading: false 
//         });
        
//         delete api.defaults.headers.common["Authorization"];
//       }
//     };

//     autoLogin();
//   }, []);

//   return (
//     <AuthContext.Provider value={{ auth, login, logout }}>
//       {children}
//     </AuthContext.Provider>
//   );
// };

// export const useAuth = () => useContext(AuthContext);

// src/context/AuthContext.js
import React, { createContext, useState, useContext, useEffect } from "react";
import api from "../api";
import { clearPushSyncCache, unsubscribeBrowserPush } from "../utils/notificationPermission";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [auth, setAuth] = useState({ 
    user: null, 
    token: null,
    loading: true
  });

  const login = async (email, password) => {
    console.log(email,password);
    
    try {
      console.log('🔐 Attempting login...');
      const res = await api.post("/auth/login", { email, password });
      console.log(res);
      
      const { staff, accessToken, refreshToken } = res.data;

      // Set authorization header
      api.defaults.headers.common["Authorization"] = `Bearer ${accessToken}`;
      
      // Store in localStorage as backup
      localStorage.setItem('userData', JSON.stringify(staff));
      localStorage.setItem('accessToken', accessToken);
      if (refreshToken) {
        localStorage.setItem('refreshToken', refreshToken);
      }
      
      // Clear previous push sync cache so newly signed-in user registers their subscription
      clearPushSyncCache();

      setAuth({ 
        user: staff, 
        token: accessToken, 
        loading: false 
      });
      
      console.log('✅ Login successful for:', staff.email);
      return staff;

    } catch (error) {
      console.error('❌ Login error:', error.response?.data || error.message);
      setAuth(prev => ({ ...prev, loading: false }));
      throw error;
    }
  };

  const logout = async () => {
    try {
      await unsubscribeBrowserPush();
      await api.post("/auth/logout");
    } catch (error) {
      console.log('Logout error:', error);
    } finally {
      // Clear birthday greeting keys so greeting shows on every login
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('birthdayGreetingShown_')) {
          localStorage.removeItem(key);
        }
      });

      setAuth({ user: null, token: null, loading: false });
      localStorage.removeItem('userData');
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      delete api.defaults.headers.common["Authorization"];
      window.location.href = '/';
    }
  };

  // ✅ INSTANT AUTO-LOGIN & ZERO-BLOCKING AUTH CHECK
  useEffect(() => {
    const autoLogin = async () => {
      const localRefreshToken = localStorage.getItem('refreshToken');
      const storedUser = localStorage.getItem('userData');
      const storedToken = localStorage.getItem('accessToken');

      // If user is not logged in, finish loading instantly without making API call!
      if (!localRefreshToken && !storedToken) {
        setAuth({ user: null, token: null, loading: false });
        return;
      }

      // Instant UI hydration from local credentials
      if (storedUser && storedToken) {
        try {
          const parsedUser = JSON.parse(storedUser);
          api.defaults.headers.common["Authorization"] = `Bearer ${storedToken}`;
          setAuth({ 
            user: parsedUser, 
            token: storedToken, 
            loading: false 
          });
        } catch (e) {
          console.error("Failed to parse stored user data", e);
        }
      }

      // Quietly validate/refresh session in background if refresh token exists
      if (localRefreshToken) {
        try {
          const response = await api.post("/auth/refresh-token", { refreshToken: localRefreshToken });
          const { accessToken, staff, refreshToken: newRefreshToken } = response.data;
          
          localStorage.setItem('accessToken', accessToken);
          localStorage.setItem('userData', JSON.stringify(staff));
          if (newRefreshToken) {
            localStorage.setItem('refreshToken', newRefreshToken);
          }
          
          api.defaults.headers.common["Authorization"] = `Bearer ${accessToken}`;
          setAuth({ 
            user: staff, 
            token: accessToken, 
            loading: false 
          });
        } catch (error) {
          console.log('Background token refresh check completed');
          if (!storedUser || !storedToken) {
            setAuth({ user: null, token: null, loading: false });
          }
        }
      } else {
        setAuth(prev => ({ ...prev, loading: false }));
      }
    };

    autoLogin();
  }, []);

  return (
    <AuthContext.Provider value={{ auth, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);