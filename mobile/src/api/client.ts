import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import {
  clearAuthSession,
  getAccessToken,
  getRefreshToken,
  saveAccessToken,
} from '../services/authStorage';

export const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL || 'https://dispensarycare.vercel.app/api'
).replace(/\/+$/, '');

type LogoutListener = () => void;
let logoutListener: LogoutListener | null = null;

export function registerLogoutListener(listener: LogoutListener): () => void {
  logoutListener = listener;
  return () => {
    if (logoutListener === listener) {
      logoutListener = null;
    }
  };
}

export const mobileApiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Attach JWT access token from Expo SecureStore
mobileApiClient.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    const token = await getAccessToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => Promise.reject(error)
);

// Single-flight token refresh queue to handle concurrent 401 responses cleanly
let isRefreshing = false;
let pendingQueue: Array<{
  resolve: (token: string) => void;
  reject: (err: unknown) => void;
}> = [];

function flushQueue(error: unknown, token: string | null) {
  pendingQueue.forEach(({ resolve, reject }) => {
    if (token) {
      resolve(token);
    } else {
      reject(error);
    }
  });
  pendingQueue = [];
}

mobileApiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | (InternalAxiosRequestConfig & { _retry?: boolean })
      | undefined;

    const status = error.response?.status;
    const isAuthEndpoint =
      originalRequest?.url?.includes('/auth/login/') ||
      originalRequest?.url?.includes('/auth/token/refresh/');

    if (status === 401 && originalRequest && !originalRequest._retry && !isAuthEndpoint) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          pendingQueue.push({
            resolve: (newToken: string) => {
              if (originalRequest.headers) {
                originalRequest.headers.Authorization = `Bearer ${newToken}`;
              }
              resolve(mobileApiClient(originalRequest));
            },
            reject,
          });
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshToken = await getRefreshToken();
        if (!refreshToken) {
          throw new Error('No refresh token available.');
        }

        const res = await axios.post<{ access: string; refresh?: string }>(
          `${API_BASE_URL}/auth/token/refresh/`,
          { refresh: refreshToken },
          { timeout: 15000 }
        );

        const newAccess = res.data.access;
        await saveAccessToken(newAccess, res.data.refresh);
        flushQueue(null, newAccess);

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccess}`;
        }
        return mobileApiClient(originalRequest);
      } catch (refreshErr) {
        flushQueue(refreshErr, null);
        await clearAuthSession();
        if (logoutListener) {
          logoutListener();
        }
        return Promise.reject(refreshErr);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export function extractApiErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const axiosErr = err as AxiosError<Record<string, unknown>>;
  if (!axiosErr.response) {
    return 'Network error. Please check your internet connection and try again.';
  }
  const data = axiosErr.response.data;
  if (typeof data === 'string') {
    return axiosErr.response.status >= 500
      ? 'Server is temporarily unavailable. Please try again shortly.'
      : data;
  }
  if (data && typeof data === 'object') {
    if (typeof data.detail === 'string') return data.detail;
    if (typeof data.message === 'string') return data.message;
    for (const key of Object.keys(data)) {
      const val = data[key];
      if (Array.isArray(val) && typeof val[0] === 'string') {
        return val[0];
      }
      if (typeof val === 'string') {
        return val;
      }
    }
  }
  return fallback;
}

export default mobileApiClient;
