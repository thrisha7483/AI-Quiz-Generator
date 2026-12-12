import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setAuthToken } from '../lib/api';
import type { User } from '../types';

interface BootstrapStatus {
  adminExists: boolean;
  envPasscodeConfigured: boolean;
}

interface AuthContextValue {
  user: User | null;
  bootstrapStatus: BootstrapStatus;
  refreshBootstrap: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    role: 'student' | 'teacher';
    institution?: string;
    preferredLanguage?: string;
  }) => Promise<User>;
  claimAdmin: (payload: {
    fullName: string;
    email: string;
    password: string;
  }) => Promise<User>;
  logout: () => void;
  setUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [bootstrapStatus, setBootstrapStatus] = useState<BootstrapStatus>({
    adminExists: true,
    envPasscodeConfigured: false,
  });

  const refreshBootstrap = useCallback(async () => {
    try {
      const status = await api.getBootstrapStatus();
      setBootstrapStatus(status);
    } catch {
      // Keep default state if server temporarily unreachable
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
  }, [refreshBootstrap]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.login({ email, password });
    setAuthToken(res.token);
    setUser(res.user);
    return res.user;
  }, []);

  const register = useCallback(
    async (payload: {
      fullName: string;
      email: string;
      password: string;
      role: 'student' | 'teacher';
      institution?: string;
      preferredLanguage?: string;
    }) => {
      const res = await api.register(payload);
      setAuthToken(res.token);
      setUser(res.user);
      return res.user;
    },
    []
  );

  const claimAdmin = useCallback(
    async (payload: { fullName: string; email: string; password: string }) => {
      const res = await api.claimAdmin(payload);
      setAuthToken(res.token);
      setUser(res.user);
      setBootstrapStatus((prev) => ({ ...prev, adminExists: true }));
      return res.user;
    },
    []
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        bootstrapStatus,
        refreshBootstrap,
        login,
        register,
        claimAdmin,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
