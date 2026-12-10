import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import mobileApiClient, {
  extractApiErrorMessage,
  registerLogoutListener,
} from '../api/client';
import {
  clearAuthSession,
  clearPendingRegistration,
  getAccessToken,
  getStoredUserProfile,
  saveAuthSession,
  savePendingRegistration,
  saveUserProfile,
} from '../services/authStorage';
import {
  CustomerRegisterPayload,
  LoginResponse,
  RegisterCustomerResponse,
  UserProfile,
  VerifyOTPResponse,
} from '../types';

export type LoginPortalScope = 'CUSTOMER' | 'PHARMACY';

const SUPERADMIN_MOBILE_BLOCK_MSG =
  'Super Admin access is available exclusively on the DispensaryCare web portal.';

interface AuthContextValue {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isInitializing: boolean;
  signIn: (identifier: string, password: string, scope?: LoginPortalScope) => Promise<UserProfile>;
  registerCustomer: (payload: CustomerRegisterPayload) => Promise<RegisterCustomerResponse>;
  verifyOtp: (email: string, otp: string) => Promise<VerifyOTPResponse>;
  resendOtp: (email: string) => Promise<{ message: string; cooldown_seconds: number }>;
  updatePendingEmail: (pendingToken: string, newEmail: string) => Promise<{ message: string; email: string; cooldown_seconds: number }>;
  requestPasswordReset: (email: string) => Promise<string>;
  updateProfile: (payload: Partial<Pick<UserProfile, 'first_name' | 'last_name' | 'phone_number' | 'city' | 'area' | 'address'>>) => Promise<UserProfile>;
  changePassword: (currentPassword: string, newPassword: string, confirmPassword: string) => Promise<string>;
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

        if (storedUser?.role === 'SUPERADMIN') {
          await clearAuthSession();
          if (active) setUser(null);
          return;
        }

        if (token && storedUser && active) {
          setUser(storedUser);
          try {
            const res = await mobileApiClient.get<UserProfile>('/auth/profile/');
            if (active && res.data) {
              if (res.data.role === 'SUPERADMIN') {
                await clearAuthSession();
                setUser(null);
                return;
              }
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

      if (loggedUser.role === 'SUPERADMIN') {
        await clearAuthSession();
        throw new Error(SUPERADMIN_MOBILE_BLOCK_MSG);
      }

      if (scope === 'CUSTOMER' && loggedUser.role !== 'CUSTOMER') {
        throw new Error(
          'This login is for customers only. Please switch to the Pharmacy tab.'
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
      if (res.data.pending_token) {
        await savePendingRegistration({
          email: res.data.email,
          pending_token: res.data.pending_token,
        });
      }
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
        if (res.data.user.role === 'SUPERADMIN') {
          await clearAuthSession();
          throw new Error(SUPERADMIN_MOBILE_BLOCK_MSG);
        }
        await clearPendingRegistration();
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

  const updatePendingEmail = useCallback(
    async (pendingToken: string, newEmail: string) => {
      const res = await mobileApiClient.post<{
        message: string;
        email: string;
        pending_token: string;
        cooldown_seconds: number;
      }>('/auth/register/update-email/', {
        pending_token: pendingToken,
        new_email: newEmail.trim().toLowerCase(),
      });
      await savePendingRegistration({
        email: res.data.email,
        pending_token: res.data.pending_token || pendingToken,
      });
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

  const updateProfile = useCallback(
    async (
      payload: Partial<
        Pick<UserProfile, 'first_name' | 'last_name' | 'phone_number' | 'city' | 'area' | 'address'>
      >
    ): Promise<UserProfile> => {
      const res = await mobileApiClient.patch<UserProfile>('/auth/profile/', payload);
      setUser(res.data);
      await saveUserProfile(res.data);
      return res.data;
    },
    []
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string, confirmPassword: string): Promise<string> => {
      const res = await mobileApiClient.post<{ message?: string }>('/auth/change-password/', {
        current_password: currentPassword,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      return res.data.message || 'Password updated successfully.';
    },
    []
  );

  const refreshProfile = useCallback(async (): Promise<UserProfile | null> => {
    try {
      const res = await mobileApiClient.get<UserProfile>('/auth/profile/');
      if (res.data.role === 'SUPERADMIN') {
        await clearAuthSession();
        setUser(null);
        return null;
      }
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
        updatePendingEmail,
        requestPasswordReset,
        updateProfile,
        changePassword,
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
