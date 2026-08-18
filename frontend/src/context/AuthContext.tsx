import React, { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import authService from '../services/auth.service';
import type { AuthUser } from '../types';

export type { AuthUser };

interface AuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (username: string, password: string) => Promise<AuthUser>;
  logout: () => void;
  isAuthenticated: () => boolean;
  hasRole: (roles: string[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Check if user is logged in on mount
  useEffect(() => {
    const initializeAuth = () => {
      try {
        const storedToken = authService.getStoredToken();
        const storedUser = authService.getStoredUser();

        if (storedToken && storedUser) {
          setUser({ ...storedUser, token: storedToken });
        }
      } catch (error) {
        console.error('Failed to parse stored auth data:', error);
        authService.clearStoredAuth();
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const login = async (username: string, password: string): Promise<AuthUser> => {
    setLoading(true);
    try {
      const data = await authService.login(username, password);

      const loggedUser: AuthUser = {
        id: data.id,
        username: data.username,
        email: data.email,
        role: data.role,
        token: data.token,
        fullName: data.fullName,
        phone: data.phone,
        branch: data.branch,
        employeeId: data.employeeId,
      };

      authService.persistAuth(loggedUser);

      setUser(loggedUser);
      return loggedUser;
    } catch (error) {
      setUser(null);
      authService.clearStoredAuth();
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    authService.clearStoredAuth();
    setUser(null);
  };

  const isAuthenticated = (): boolean => {
    return !!user;
  };

  const hasRole = (roles: string[]): boolean => {
    if (!user) return false;
    return roles.includes(user.role);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAuthenticated, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};