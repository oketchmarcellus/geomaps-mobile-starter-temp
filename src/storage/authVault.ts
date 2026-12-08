// @/src/utils/storage/mmkvFiles/authVault.ts
// Replaces storing raw WordPress passwords (secure_wp_pass) in MMKV with hardware-backed session 
// tokens (JWT or Application Passwords) inside expo-secure-store
import * as SecureStore from 'expo-secure-store';

const AUTH_TOKEN_KEY = 'wp_session_bearer_token';
const USER_PROFILE_KEY = 'wp_user_basic_profile';

export interface StoredUserProfile {
  id: number;
  username: string;
  displayName: string;
  email?: string;
}

export const AuthVault = {
  /** Saves the WordPress JWT / Application Token and basic user profile securely */
  async saveSession(token: string, profile: StoredUserProfile): Promise<void> {
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
    await SecureStore.setItemAsync(USER_PROFILE_KEY, JSON.stringify(profile));
  },

  /** Retrieves the active Bearer token for authenticated REST requests */
  async getToken(): Promise<string | null> {
    return await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
  },

  /** Retrieves the cached basic user profile */
  async getProfile(): Promise<StoredUserProfile | null> {
    const raw = await SecureStore.getItemAsync(USER_PROFILE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as StoredUserProfile;
    } catch {
      return null;
    }
  },

  /** Clears all sensitive credentials on logout */
  async clearSession(): Promise<void> {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_PROFILE_KEY);
  },
};
