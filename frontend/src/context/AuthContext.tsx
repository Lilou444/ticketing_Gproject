import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User, UserRole } from '../types';

interface AuthContextType {
  user: User | null;
  login: (role: UserRole) => void;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | null>(null);

const USER_PROFILES: Record<UserRole, User> = {
  ADMIN: {
    id: 'user-admin-001',
    nom: 'Sophie Lambert',
    role: 'ADMIN',
    email: 'sophie.lambert@entreprise.fr',
  },
  PLANIFICATEUR: {
    id: 'user-plan-001',
    nom: 'Marc Fontaine',
    role: 'PLANIFICATEUR',
    email: 'marc.fontaine@entreprise.fr',
  },
  TECHNICIEN: {
    id: 'user-tech-001',
    nom: 'Alice Martin',
    role: 'TECHNICIEN',
    email: 'alice.martin@entreprise.fr',
  },
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const stored = localStorage.getItem('plannipsa_user');
    if (stored) {
      try {
        setUser(JSON.parse(stored) as User);
      } catch {
        localStorage.removeItem('plannipsa_user');
      }
    }
  }, []);

  const login = (role: UserRole) => {
    const profile = USER_PROFILES[role];
    setUser(profile);
    localStorage.setItem('plannipsa_user', JSON.stringify(profile));
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('plannipsa_user');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
