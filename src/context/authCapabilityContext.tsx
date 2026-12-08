// @/src/context/AuthCapabilityContext.tsx
// Evaluates WordPress admin capabilities in memory on startup using your AuthVault token—avoiding 
// stale or tamperable disk flags.
import { AuthVault } from '@/src/storage/';
import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

interface AuthCapabilityState {
  isAdmin: boolean;
  isLoadingRole: boolean;
  refreshCapabilities: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthCapabilityContext = createContext<AuthCapabilityState>({
  isAdmin: false,
  isLoadingRole: true,
  refreshCapabilities: async () => {},
  logout: async () => {},
});

export const AuthCapabilityProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoadingRole, setIsLoadingRole] = useState(true);

  const refreshCapabilities = useCallback(async () => {
    setIsLoadingRole(true);
    try {
      const token = await AuthVault.getToken();
      if (!token) {
        setIsAdmin(false);
        return;
      }

      const baseUrl = process.env.EXPO_PUBLIC_BIM_BASE_URL;
      const res = await fetch(`${baseUrl}/wp-json/wp/v2/users/me?context=edit`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!res.ok) {
        setIsAdmin(false);
        return;
      }

      const user = await res.json();
      setIsAdmin(Boolean(user?.capabilities?.manage_options));
    } catch {
      // Fail closed to visitor mode if verification fails
      setIsAdmin(false);
    } finally {
      setIsLoadingRole(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await AuthVault.clearSession();
    setIsAdmin(false);
  }, []);

  useEffect(() => {
    refreshCapabilities();
  }, [refreshCapabilities]);

  return (
    <AuthCapabilityContext.Provider
      value={{ isAdmin, isLoadingRole, refreshCapabilities, logout }}
    >
      {children}
    </AuthCapabilityContext.Provider>
  );
};

export const useAuthCapabilities = () => useContext(AuthCapabilityContext);
