import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import mobileApiClient, {
  extractApiErrorMessage,
  registerLogoutListener,
} from '../api/client';
import {
  clearAuthSession,
  getAccessToken,
  getStoredUserProfile,
  saveAuthSession,
  saveUserProfile,
} from '../services/authStorage';
import {
  CustomerRegisterPayload,
  LoginResponse,
  RegisterCustomerResponse,
  UserProfile,
  VerifyOTPResponse,
} from '../types';

export type LoginPortalScope = 'CUSTOMER' | 'PHARMACY' | 'SUPERADMIN';

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  signIn: (identifier: string, password: string, scope?: LoginPortalScope) => Promise<UserProfile>;
  registerCustomer: (payload: CustomerRegisterPayload) => Promise<RegisterCustomerResponse>;
  verifyOtp: (email: string, otp: string) => Promise<VerifyOTPResponse>;
  resendOtp: (email: string) => Promise<{ message: string; cooldown_seconds: number }>;
  requestPasswordReset: (email: string) => Promise<string>;
  refreshProfile: () => Promise<UserProfile | null>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);

  const signOut = useCallback(async () => {
    await clearAuthSession();
    setUser(null);
  }, []);

  useEffect(() => {
    const unregister = registerLogoutListener(() => {
      setUser(null);
    });
    return unregister;
  }, []);

  // Restore session from Expo SecureStore and validate with /auth/profile/
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [token, storedUser] = await Promise.all([
          getAccessToken(),
          getStoredUserProfile(),
        ]);

        if (token && storedUser && active) {
          setUser(storedUser);
          try {
            const res = await mobileApiClient.get<UserProfile>('/auth/profile/');
            if (active && res.data) {
              setUser(res.data);
              await saveUserProfile(res.data);
            }
          } catch {
            // Token refresh interceptor already clears session if refresh fails
          }
        }
      } finally {
        if (active) {
          setIsInitializing(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const signIn = useCallback(
    async (identifier: string, password: string, scope?: LoginPortalScope): Promise<UserProfile> => {
      const res = await mobileApiClient.post<LoginResponse>('/auth/login/', {
        username: identifier.trim(),
        password,
      });

      const loggedUser = res.data.user;

      if (scope === 'CUSTOMER' && loggedUser.role !== 'CUSTOMER') {
        throw new Error(
          'This login is for customers only. Please switch to the Pharmacy & Staff tab.'
        );
      }
      if (
        scope === 'PHARMACY' &&
        loggedUser.role !== 'PHARMACY_OWNER' &&
        loggedUser.role !== 'PHARMACY_EMPLOYEE'
      ) {
        throw new Error(
          'This login is reserved for pharmacy owners and staff accounts.'
        );
      }
      if (scope === 'SUPERADMIN' && loggedUser.role !== 'SUPERADMIN') {
        throw new Error(
          'Access denied. Only platform Super Admin accounts can sign in here.'
        );
      }

      await saveAuthSession(
        { access: res.data.access, refresh: res.data.refresh },
        loggedUser
      );
      setUser(loggedUser);
      return loggedUser;
    },
    []
  );

  const registerCustomer = useCallback(
    async (payload: CustomerRegisterPayload): Promise<RegisterCustomerResponse> => {
      const res = await mobileApiClient.post<RegisterCustomerResponse>(
        '/auth/register/customer/',
        payload
      );
      return res.data;
    },
    []
  );

  const verifyOtp = useCallback(
    async (email: string, otp: string): Promise<VerifyOTPResponse> => {
      const res = await mobileApiClient.post<VerifyOTPResponse>('/auth/verify-otp/', {
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
        purpose: 'REGISTRATION',
      });
      if (res.data.verified && res.data.tokens && res.data.user) {
        await saveAuthSession(res.data.tokens, res.data.user);
        setUser(res.data.user);
      }
      return res.data;
    },
    []
  );

  const resendOtp = useCallback(
    async (email: string): Promise<{ message: string; cooldown_seconds: number }> => {
      const res = await mobileApiClient.post<{ message: string; cooldown_seconds: number }>(
        '/auth/resend-otp/',
        {
          email: email.trim().toLowerCase(),
          purpose: 'REGISTRATION',
        }
      );
      return res.data;
    },
    []
  );

  const requestPasswordReset = useCallback(async (email: string): Promise<string> => {
    try {
      const res = await mobileApiClient.post<{ message?: string }>(
        '/auth/password-reset/request/',
        { email: email.trim().toLowerCase() }
      );
      return (
        res.data.message ||
        'If an account exists for that email, password reset instructions have been sent.'
      );
    } catch (err) {
      throw new Error(extractApiErrorMessage(err));
    }
  }, []);

  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    try {
      const res = await mobileApiClient.get<UserProfile>('/auth/profile/');
      setUser(res.data);
      await saveUserProfile(res.data);
      return res.data;
    } catch {
      return null;
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isInitializing,
        signIn,
        registerCustomer,
        verifyOtp,
        resendOtp,
        requestPasswordReset,
        refreshProfile,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}
