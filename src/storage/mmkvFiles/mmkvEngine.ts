// @/src/utils/storage/mmkvEngine.ts
// Connects getSecureMMKV() alongside your fast unencrypted instances (appStateStorage and offlineCacheStorage) 
// and provides all reusable, type-safe storage helpers.
import { createMMKV, MMKV } from 'react-native-mmkv';
import { getSecureMMKV } from './mmkvBootstrap';

// ============================================================================
// 1. PARTITIONED INSTANCES
// ============================================================================

/** Encrypted instance accessor (requires initializeSecureMMKV() on boot) */
export const secureStorage = (): MMKV => getSecureMMKV();

/** Fast unencrypted instance for UI state, flags, and sync watermarks */
export const appStateStorage = createMMKV({
  id: 'app-ui-state',
});

/** Dedicated unencrypted instance for bounded queues & lightweight caches */
export const offlineCacheStorage = createMMKV({
  id: 'app-offline-cache',
});

// ============================================================================
// 2. TYPE-SAFE STORAGE PRIMITIVES
// ============================================================================

interface CacheEnvelope<T> {
  timestamp: number;
  data: T;
}

export const StorageUtils = {
  /** Safely serializes and writes any JSON-compatible value */
  setJSON<T>(instance: MMKV, key: string, value: T): void {
    try {
      instance.set(key, JSON.stringify(value));
    } catch (error) {
      console.error(`[MMKV] Serialization failed for key "${key}":`, error);
    }
  },

  /** Safely reads and parses JSON with a guaranteed typed fallback */
  getJSON<T>(instance: MMKV, key: string, fallback: T): T {
    const raw = instance.getString(key);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      console.warn(`[MMKV] Corrupted JSON at key "${key}". Returning fallback.`);
      return fallback;
    }
  },

  /** Writes data wrapped with a creation timestamp for TTL expiration */
  setWithTTL<T>(instance: MMKV, key: string, data: T): void {
    const envelope: CacheEnvelope<T> = {
      timestamp: Date.now(),
      data,
    };
    this.setJSON(instance, key, envelope);
  },

  /** Reads TTL-wrapped data; auto-evicts and returns null if expired */
  getWithTTL<T>(instance: MMKV, key: string, ttlMs: number): T | null {
    const envelope = this.getJSON<CacheEnvelope<T> | null>(instance, key, null);
    if (!envelope || typeof envelope.timestamp !== 'number') return null;

    if (Date.now() - envelope.timestamp > ttlMs) {
      instance.remove(key);
      return null;
    }
    return envelope.data;
  },

  /** Appends an item to a bounded FIFO queue */
  appendBounded<T>(instance: MMKV, key: string, item: T, maxItems: number): T[] {
    const current = this.getJSON<T[]>(instance, key, []);
    const updated = [...current, item].slice(-maxItems);
    this.setJSON(instance, key, updated);
    return updated;
  },

  /** Prepends a deduplicated item to a bounded recent-history list (LRU) */
  prependUnique<T>(
    instance: MMKV,
    key: string,
    newItem: T,
    isEqual: (a: T, b: T) => boolean,
    maxItems: number
  ): T[] {
    const current = this.getJSON<T[]>(instance, key, []);
    const filtered = current.filter((existing) => !isEqual(existing, newItem));
    const updated = [newItem, ...filtered].slice(0, maxItems);
    this.setJSON(instance, key, updated);
    return updated;
  },

  /** Safely drains the first `count` items from a queue without losing mid-flight appends */
  drainQueue<T>(instance: MMKV, key: string, count: number): void {
    const current = this.getJSON<T[]>(instance, key, []);
    if (count >= current.length) {
      instance.remove(key);
    } else {
      this.setJSON(instance, key, current.slice(count));
    }
  },
};
