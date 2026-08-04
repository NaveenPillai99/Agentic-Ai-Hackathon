'use client';

import { createContext, useContext, useEffect, useState, useMemo, useCallback } from 'react';

export type UserRole = 'hospital' | 'patient' | 'insurer' | 'guest';

export type UserProfile = {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  organization: string;
  idNumber: string;
  title: string;
  token?: string;
};

// Client-side lightweight JWT helper for session bootstrap
function createSessionToken(profile: Omit<UserProfile, 'token'>): string {
  const header = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const now = Math.floor(Date.now() / 1000);
  const payload = btoa(
    JSON.stringify({
      id: profile.id,
      name: profile.name,
      role: profile.role,
      email: profile.email,
      organization: profile.organization,
      idNumber: profile.idNumber,
      iat: now,
      exp: now + 24 * 60 * 60,
    })
  );
  return `${header}.${payload}.care-mediator-session-signature`;
}

export const MOCK_USERS: Record<Exclude<UserRole, 'guest'>, UserProfile> = {
  hospital: {
    id: 'usr-hosp-101',
    name: 'Dr. Rajesh Sharma',
    role: 'hospital',
    email: 'rajesh.sharma@sunrisehospital.com',
    organization: 'Sunrise General Hospital',
    idNumber: 'EMP-HOSP-882',
    title: 'Chief Medical Officer / Admin',
    token: createSessionToken({
      id: 'usr-hosp-101',
      name: 'Dr. Rajesh Sharma',
      role: 'hospital',
      email: 'rajesh.sharma@sunrisehospital.com',
      organization: 'Sunrise General Hospital',
      idNumber: 'EMP-HOSP-882',
      title: 'Chief Medical Officer / Admin',
    }),
  },
  patient: {
    id: 'usr-pat-202',
    name: 'Meera Nair',
    role: 'patient',
    email: 'meera.nair@example.com',
    organization: 'Self (Policyholder)',
    idNumber: 'POL-STAR-44912',
    title: 'Insured Patient',
    token: createSessionToken({
      id: 'usr-pat-202',
      name: 'Meera Nair',
      role: 'patient',
      email: 'meera.nair@example.com',
      organization: 'Self (Policyholder)',
      idNumber: 'POL-STAR-44912',
      title: 'Insured Patient',
    }),
  },
  insurer: {
    id: 'usr-ins-303',
    name: 'Vikram Sethi',
    role: 'insurer',
    email: 'vikram.sethi@starhealth.com',
    organization: 'Star Health Insurance',
    idNumber: 'AGT-LIC-9904',
    title: 'Senior Claims Adjudicator',
    token: createSessionToken({
      id: 'usr-ins-303',
      name: 'Vikram Sethi',
      role: 'insurer',
      email: 'vikram.sethi@starhealth.com',
      organization: 'Star Health Insurance',
      idNumber: 'AGT-LIC-9904',
      title: 'Senior Claims Adjudicator',
    }),
  },
};

const AUTH_STORAGE_KEY = 'care-mediator:active-user-v2';

type AuthContextValue = {
  user: UserProfile | null;
  token: string | null;
  loginAsRole: (role: Exclude<UserRole, 'guest'>) => void;
  loginCustom: (profile: UserProfile) => void;
  loginWithPassword: (email: string, pass: string) => Promise<UserProfile>;
  registerUser: (data: {
    email: string;
    password: string;
    name: string;
    role: 'hospital' | 'patient' | 'insurer';
    organization?: string;
    idNumber?: string;
    title?: string;
  }) => Promise<UserProfile>;
  logout: () => void;
  isAuthenticated: boolean;
  canAccessRole: (targetRole: UserRole) => boolean;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    Promise.resolve().then(() => {
      try {
        const stored = window.localStorage.getItem(AUTH_STORAGE_KEY);
        if (stored) setUser(JSON.parse(stored));
      } catch {
        // ignore corrupt stored value
      } finally {
        setHydrated(true);
      }
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (user) {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(user));
    } else {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  }, [user, hydrated]);

  const loginAsRole = useCallback((role: Exclude<UserRole, 'guest'>) => {
    setUser(MOCK_USERS[role]);
  }, []);

  const loginCustom = useCallback((profile: UserProfile) => {
    const fullProfile: UserProfile = {
      ...profile,
      token: profile.token || createSessionToken(profile),
    };
    setUser(fullProfile);
  }, []);

  const loginWithPassword = useCallback(async (email: string, pass: string) => {
    const { loginApi } = await import('./api');
    const res = await loginApi(email, pass);
    const profile: UserProfile = {
      ...res.user,
      token: res.token,
    };
    setUser(profile);
    return profile;
  }, []);

  const registerUser = useCallback(
    async (data: {
      email: string;
      password: string;
      name: string;
      role: 'hospital' | 'patient' | 'insurer';
      organization?: string;
      idNumber?: string;
      title?: string;
    }) => {
      const { registerApi } = await import('./api');
      const res = await registerApi(data);
      const profile: UserProfile = {
        ...res.user,
        token: res.token,
      };
      setUser(profile);
      return profile;
    },
    []
  );

  const logout = useCallback(() => {
    setUser(null);
  }, []);

  const canAccessRole = useCallback(
    (targetRole: UserRole) => {
      if (!user) return false;
      return user.role === targetRole;
    },
    [user]
  );

  const value = useMemo(
    () => ({
      user,
      token: user?.token || null,
      loginAsRole,
      loginCustom,
      loginWithPassword,
      registerUser,
      logout,
      isAuthenticated: Boolean(user),
      canAccessRole,
    }),
    [user, loginAsRole, loginCustom, loginWithPassword, registerUser, logout, canAccessRole]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}
