// @/src/utils/storage/appStorage.ts
// Your unified, synchronous API for fast app state, notification watermarks, search history, and the 
// bounded telemetry queue.
import {
  appStateStorage,
  offlineCacheStorage,
  secureStorage,
  StorageUtils,
} from './mmkvEngine';

const KEYS = {
  PUSH_TOKEN: 'device_push_token',
  LAST_READ_NOTIF: 'notif_last_read_id',
  LAST_NOTIFIED_ID: 'notif_last_notified_id',
  NOTIF_CACHE: 'notif_messages_stream',
  UI_EXPANDED_GROUPS: 'manifest_expanded_groups',
  UI_EXPANDED_SUBGROUPS: 'manifest_expanded_subgroups',
  SEARCH_HISTORY: 'recent_search_queries_history',
  TELEMETRY_QUEUE: 'offline_heatmap_tap_coordinates_log',
} as const;

const LIMITS = {
  MAX_SEARCH_HISTORY: 3,
  MAX_TELEMETRY_LOGS: 2000,
  MAX_CACHED_NOTIFS: 50,
} as const;

export interface SearchHistoryItem {
  id: string;
  description: string;
  location: { lat: number; lng: number };
}

export interface HeatmapTapEntry {
  latitude: number;
  longitude: number;
  fid: string;
  weight: number;
  timestamp: number;
}

export const AppStorage = {
  // --------------------------------------------------------------------------
  // 1. ENCRYPTED DEVICE TOKENS
  // --------------------------------------------------------------------------
  setRegisteredPushToken: (token: string) =>
    secureStorage().set(KEYS.PUSH_TOKEN, token),

  getRegisteredPushToken: (): string | null =>
    secureStorage().getString(KEYS.PUSH_TOKEN) ?? null,

  // --------------------------------------------------------------------------
  // 2. NOTIFICATION WATERMARKS & STREAM
  // --------------------------------------------------------------------------
  setLastReadNotificationId: (id: string) =>
    appStateStorage.set(KEYS.LAST_READ_NOTIF, String(id)),

  getLastReadNotificationId: (): string =>
    appStateStorage.getString(KEYS.LAST_READ_NOTIF) ?? '0',

  setLastNotifiedNotificationId: (id: string) =>
    appStateStorage.set(KEYS.LAST_NOTIFIED_ID, String(id)),

  getLastNotifiedNotificationId: (): string =>
    appStateStorage.getString(KEYS.LAST_NOTIFIED_ID) ?? '0',

  setCachedNotifications: <T>(messages: T[]) =>
    StorageUtils.setJSON(
      offlineCacheStorage,
      KEYS.NOTIF_CACHE,
      messages.slice(0, LIMITS.MAX_CACHED_NOTIFS)
    ),

  getCachedNotifications: <T>(): T[] =>
    StorageUtils.getJSON<T[]>(offlineCacheStorage, KEYS.NOTIF_CACHE, []),

  // --------------------------------------------------------------------------
  // 3. UI ACCORDION CONTINUITY
  // --------------------------------------------------------------------------
  saveManifestExpandedGroups: (groupIds: string[]) =>
    StorageUtils.setJSON(appStateStorage, KEYS.UI_EXPANDED_GROUPS, groupIds),

  getManifestExpandedGroups: (): string[] =>
    StorageUtils.getJSON<string[]>(appStateStorage, KEYS.UI_EXPANDED_GROUPS, []),

  saveManifestExpandedSubGroups: (subGroupIds: string[]) =>
    StorageUtils.setJSON(appStateStorage, KEYS.UI_EXPANDED_SUBGROUPS, subGroupIds),

  getManifestExpandedSubGroups: (): string[] =>
    StorageUtils.getJSON<string[]>(appStateStorage, KEYS.UI_EXPANDED_SUBGROUPS, []),

  // --------------------------------------------------------------------------
  // 4. BOUNDED SEARCH HISTORY (LRU)
  // --------------------------------------------------------------------------
  saveSearchHistory: (description: string, location: { lat: number; lng: number }) => {
    const newItem: SearchHistoryItem = {
      id: Date.now().toString(),
      description,
      location,
    };
    return StorageUtils.prependUnique(
      offlineCacheStorage,
      KEYS.SEARCH_HISTORY,
      newItem,
      (a, b) => a.description === b.description,
      LIMITS.MAX_SEARCH_HISTORY
    );
  },

  getSearchHistory: (): SearchHistoryItem[] =>
    StorageUtils.getJSON<SearchHistoryItem[]>(offlineCacheStorage, KEYS.SEARCH_HISTORY, []),

  clearSearchHistory: () => offlineCacheStorage.remove(KEYS.SEARCH_HISTORY),

  // --------------------------------------------------------------------------
  // 5. BOUNDED OFFLINE TELEMETRY QUEUE
  // --------------------------------------------------------------------------
  logHeatmapTap: (latitude: number, longitude: number, fid = '') => {
    const entry: HeatmapTapEntry = {
      latitude: Number(latitude),
      longitude: Number(longitude),
      fid,
      weight: 1,
      timestamp: Date.now(),
    };
    StorageUtils.appendBounded(
      offlineCacheStorage,
      KEYS.TELEMETRY_QUEUE,
      entry,
      LIMITS.MAX_TELEMETRY_LOGS
    );
  },

  getHeatmapTaps: (): HeatmapTapEntry[] =>
    StorageUtils.getJSON<HeatmapTapEntry[]>(offlineCacheStorage, KEYS.TELEMETRY_QUEUE, []),

  drainHeatmapTaps: (syncedCount: number) =>
    StorageUtils.drainQueue<HeatmapTapEntry>(
      offlineCacheStorage,
      KEYS.TELEMETRY_QUEUE,
      syncedCount
    ),

  clearHeatmapTaps: () => offlineCacheStorage.remove(KEYS.TELEMETRY_QUEUE),

  // --------------------------------------------------------------------------
  // 6. GLOBAL STORAGE WIPE
  // --------------------------------------------------------------------------
  clearAllAppStorage: () => {
    secureStorage().clearAll();
    appStateStorage.clearAll();
    offlineCacheStorage.clearAll();
  },
};
