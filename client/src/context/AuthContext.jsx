import { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../api';

// Holds the logged-in user for the whole app.
// Any component can call useAuth() to read the user or log in and out.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true until we know if a session exists

  // On first load, ask the server who we are. The cookie is sent automatically.
  useEffect(() => {
    authApi
      .me()
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  async function login(values) {
    const data = await authApi.login(values);
    setUser(data.user);
  }

  async function register(values) {
    const data = await authApi.register(values);
    setUser(data.user);
  }

  async function logout() {
    await authApi.logout();
    setUser(null);
  }

  // Called after the profile is edited, so the new name etc. show everywhere.
  function updateUser(updatedUser) {
    setUser(updatedUser);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
