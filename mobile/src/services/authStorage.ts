import * as SecureStore from 'expo-secure-store';
import { AuthTokens, UserProfile } from '../types';

const ACCESS_TOKEN_KEY = 'dispensarycare_access_token';
const REFRESH_TOKEN_KEY = 'dispensarycare_refresh_token';
const USER_PROFILE_KEY = 'dispensarycare_user_profile';

export async function saveAuthSession(
  tokens: AuthTokens,
  user: UserProfile
): Promise<void> {
  await Promise.all([
    SecureStore.setItemAsync(ACCESS_TOKEN_KEY, tokens.access),
    SecureStore.setItemAsync(REFRESH_TOKEN_KEY, tokens.refresh),
    SecureStore.setItemAsync(USER_PROFILE_KEY, JSON.stringify(user)),
  ]);
}

export async function getAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(REFRESH_TOKEN_KEY);
}

export async function saveAccessToken(access: string, refresh?: string): Promise<void> {
  const ops: Promise<void>[] = [SecureStore.setItemAsync(ACCESS_TOKEN_KEY, access)];
  if (refresh) {
    ops.push(SecureStore.setItemAsync(REFRESH_TOKEN_KEY, refresh));
  }
  await Promise.all(ops);
}

export async function saveUserProfile(user: UserProfile): Promise<void> {
  await SecureStore.setItemAsync(USER_PROFILE_KEY, JSON.stringify(user));
}

export async function getStoredUserProfile(): Promise<UserProfile | null> {
  const raw = await SecureStore.getItemAsync(USER_PROFILE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export async function clearAuthSession(): Promise<void> {
  await Promise.all([
    SecureStore.deleteItemAsync(ACCESS_TOKEN_KEY),
    SecureStore.deleteItemAsync(REFRESH_TOKEN_KEY),
    SecureStore.deleteItemAsync(USER_PROFILE_KEY),
  ]);
}
