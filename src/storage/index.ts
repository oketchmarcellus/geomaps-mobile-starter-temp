//barrel file to federate all storage modules and helpers into a single import path
// @/src/utils/storage/index.ts

// 1. Encryption setup which runs once in root _layout.tsx before the app renders)
export {
    getSecureMMKV, initializeSecureMMKV
} from './mmkvFiles/mmkvBootstrap';

// 2. Core MMKV storage instances and safe JSON/TTL helpers
export {
    appStateStorage,
    offlineCacheStorage, secureStorage, StorageUtils
} from './mmkvFiles/mmkvEngine';

// 3. Fast local storage for App UI state, notification watermarks, search history, and offline Telemetry logs
export {
    AppStorage, type HeatmapTapEntry, type SearchHistoryItem
} from './mmkvFiles/appStorage';

// 4. Hybrid FileSystem + MMKV TTL Spatial Cache(A hybrid File-based cache for heavy map layers and uses MMKV only to track when the file expires)
export {
    SpatialFileCache,
    type SpatialCacheReadResult
} from './spatialFileCache';

// 5. Secure OS-level vault (iOS Keychain / Android EncryptedSharedPreferences) for auth tokens and profile data
export {
    AuthVault,
    type StoredUserProfile
} from './authVault';

