// @/src/utils/storage/spatialFileCache.ts
// Offloads large spatial vector/GeoJSON payloads to the device filesystem (expo-file-system)
// while keeping a tiny TTL metadata record in MMKV for instant expiration checks.
import { File, Paths } from 'expo-file-system';
import { offlineCacheStorage, StorageUtils } from './mmkvFiles/mmkvEngine';

const SPATIAL_META_KEY = 'spatial_vector_cache_meta';
const SPATIAL_FILE_NAME = 'offline_spatial_vectors.json';
const DEFAULT_TTL_MS = 3 * 24 * 60 * 60 * 1000; // 3 Days
const MIN_FREE_DISK_BYTES = 50 * 1024 * 1024; // 50 MB safety buffer

interface SpatialCacheMeta {
  timestamp: number;
  fileUri: string;
  byteSize?: number;
}

export interface SpatialCacheReadResult<T> {
  data: T;
  isStale: boolean;
}

export const SpatialFileCache = {
  /**
   * Fetches spatial JSON from WordPress API, validates JSON integrity, and writes directly to disk.
   */
  async syncFromApi(
    endpointUrl: string,
    authToken?: string | null,
    requiredFreeBytes: number = MIN_FREE_DISK_BYTES
  ): Promise<{ success: boolean; reason?: 'insufficient_storage' | 'network_error'; byteSize?: number }> {
    const targetFile = new File(Paths.document, SPATIAL_FILE_NAME);

    try {
      // 1. Pre-flight disk space check
      if (Paths.availableDiskSpace < requiredFreeBytes) {
        console.warn(
          `[SpatialFileCache] Low disk space (${Math.round(Paths.availableDiskSpace / 1024 / 1024)} MB free). Skipping download.`
        );
        return { success: false, reason: 'insufficient_storage' };
      }

      const headers: Record<string, string> = {
        Accept: 'application/json',
        'User-Agent': 'GeoPointMobileApp/1.0 (Android; Expo)',
      };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }

      // 2. Fetch JSON payload from WordPress REST API
      const response = await fetch(endpointUrl, { headers });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: Failed to fetch spatial features`);
      }

      const rawJson = await response.text();

      if (!rawJson || rawJson.trim().length === 0) {
        throw new Error('Spatial API returned an empty response');
      }

      // Validate that response is valid JSON before overwriting existing cache
      JSON.parse(rawJson);

      // 3. Ensure parent directory exists and write validated JSON to disk
      if (!Paths.document.exists) {
        Paths.document.create({ intermediates: true });
      }
      if (targetFile.exists) {
        targetFile.delete();
      }
      targetFile.create();
      targetFile.write(rawJson);

      const byteSize = targetFile.size;

      // 4. Stamp fresh TTL metadata in MMKV
      const meta: SpatialCacheMeta = {
        timestamp: Date.now(),
        fileUri: targetFile.uri,
        byteSize,
      };
      StorageUtils.setJSON(offlineCacheStorage, SPATIAL_META_KEY, meta);

      return { success: true, byteSize };
    } catch (error) {
      console.error('[SpatialFileCache] Sync failed:', error);
      return { success: false, reason: 'network_error' };
    }
  },

  /**
   * Returns cached data along with an `isStale` flag for stale-while-revalidate rendering.
   */
  async getWithStatus<T>(ttlMs: number = DEFAULT_TTL_MS): Promise<SpatialCacheReadResult<T> | null> {
    const meta = StorageUtils.getJSON<SpatialCacheMeta | null>(
      offlineCacheStorage,
      SPATIAL_META_KEY,
      null
    );

    if (!meta || typeof meta.timestamp !== 'number') return null;

    const targetFile = new File(Paths.document, SPATIAL_FILE_NAME);

    try {
      if (!targetFile.exists) {
        offlineCacheStorage.remove(SPATIAL_META_KEY);
        return null;
      }

      const rawContent = await targetFile.text();
      const data = JSON.parse(rawContent) as T;
      const isStale = Date.now() - meta.timestamp > ttlMs;

      return { data, isStale };
    } catch {
      await this.clear();
      return null;
    }
  },

  async clear(): Promise<void> {
    offlineCacheStorage.remove(SPATIAL_META_KEY);
    const targetFile = new File(Paths.document, SPATIAL_FILE_NAME);
    if (targetFile.exists) targetFile.delete();
  },
};