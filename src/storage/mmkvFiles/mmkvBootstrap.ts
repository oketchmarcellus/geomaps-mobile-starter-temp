// @/src/utils/storage/mmkvBootstrap.ts
// Generates and caches your hardware-backed 256-bit AES key in expo-secure-store on first launch 
// and initializes the encrypted MMKV instance.
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { createMMKV, MMKV } from 'react-native-mmkv';

const KEYSTORE_ALIAS = 'com.marcos89.geopointapp.mmkv_aes_key';
const SECURE_INSTANCE_ID = 'app-secure-vault';

let secureInstance: MMKV | null = null;

/**
 * Unlocks or generates the hardware-backed AES key and initializes encrypted MMKV.
 * Must be awaited in root _layout.tsx before rendering screens.
 */

export async function initializeSecureMMKV(): Promise<MMKV> {
  if (secureInstance) return secureInstance;

  let encryptionKey = await SecureStore.getItemAsync(KEYSTORE_ALIAS);

  if (!encryptionKey) {
    // Generate 16 random bytes -> 32-character hex string (256-bit AES key)
    const randomBytes = await Crypto.getRandomBytesAsync(16);
    encryptionKey = Array.from(randomBytes)
      .map((byte) => byte.toString(16).padStart(2, '0'))
      .join('');

    await SecureStore.setItemAsync(KEYSTORE_ALIAS, encryptionKey);
  }

  secureInstance = createMMKV({
    id: SECURE_INSTANCE_ID,
    encryptionKey,
  });

  return secureInstance;
}

// Returns the unlocked encrypted MMKV instance for synchronous reads and writes.
export function getSecureMMKV(): MMKV {
  if (!secureInstance) {
    throw new Error(
      '[MMKV] getSecureMMKV() called before initializeSecureMMKV() resolved in _layout.tsx.'
    );
  }
  return secureInstance;
}
