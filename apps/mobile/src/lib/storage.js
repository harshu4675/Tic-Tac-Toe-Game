import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDateKey } from '@scrollblock/shared';

const ACCESS_KEY = 'scrollblock_access_token';
const REFRESH_KEY = 'scrollblock_refresh_token';
const USER_KEY = 'scrollblock_user_profile';
const LOCAL_USAGE_PREFIX = 'scrollblock_local_usage_';

export const secureStorage = {
  async saveSession({ accessToken, refreshToken, user }) {
    await Promise.all([
      SecureStore.setItemAsync(ACCESS_KEY, accessToken),
      SecureStore.setItemAsync(REFRESH_KEY, refreshToken),
      AsyncStorage.setItem(USER_KEY, JSON.stringify(user))
    ]);
  },

  async loadSession() {
    const [accessToken, refreshToken, userJson] = await Promise.all([
      SecureStore.getItemAsync(ACCESS_KEY),
      SecureStore.getItemAsync(REFRESH_KEY),
      AsyncStorage.getItem(USER_KEY)
    ]);
    return {
      accessToken,
      refreshToken,
      user: userJson ? JSON.parse(userJson) : null
    };
  },

  async clearSession() {
    await Promise.all([
      SecureStore.deleteItemAsync(ACCESS_KEY),
      SecureStore.deleteItemAsync(REFRESH_KEY),
      AsyncStorage.removeItem(USER_KEY)
    ]);
  }
};

export const localUsageStore = {
  async recordLocalUsage(appKey, minutesUsed, dateKey = getDateKey()) {
    const storageKey = `${LOCAL_USAGE_PREFIX}${dateKey}`;
    const raw = await AsyncStorage.getItem(storageKey);
    const current = raw ? JSON.parse(raw) : {};
    current[appKey] = Math.round(Number(minutesUsed) * 10) / 10;
    await AsyncStorage.setItem(storageKey, JSON.stringify(current));
    return current;
  },

  async getLocalUsage(dateKey = getDateKey()) {
    const storageKey = `${LOCAL_USAGE_PREFIX}${dateKey}`;
    const raw = await AsyncStorage.getItem(storageKey);
    return raw ? JSON.parse(raw) : {};
  },

  async clearAllLocalUsage() {
    const keys = await AsyncStorage.getAllKeys();
    const usageKeys = keys.filter((k) => k.startsWith(LOCAL_USAGE_PREFIX));
    if (usageKeys.length > 0) {
      await AsyncStorage.multiRemove(usageKeys);
    }
  }
};
