// @/src/hooks/useAllMapLayers.ts
import { AuthVault, appStateStorage } from '@/src/storage';
import { MapViewport, useSpatialStore } from '@/src/storage/useSpatialStore';
import { useCallback, useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';

const LAST_ETAG_KEY = 'spatial_server_etag';

export function useAllMapLayers(viewport?: MapViewport) {
  const layersData = useSpatialStore((state) => state.layersData);
  const allFeaturesData = useSpatialStore((state) => state.allFeaturesData);
  const isLoading = useSpatialStore((state) => state.isLoading);
  const isSyncingBackground = useSpatialStore((state) => state.isSyncingBackground);
  const syncSpatialLayers = useSpatialStore((state) => state.syncSpatialLayers);
  const updateViewport = useSpatialStore((state) => state.updateViewport);

  const appState = useRef<AppStateStatus>(AppState.currentState);

  const zoom = viewport?.zoom ?? 10;
  const bounds = viewport?.bounds ?? null;

  // 1. Re-filter layers in memory whenever map camera moves/zooms
  useEffect(() => {
    updateViewport({ zoom, bounds });
  }, [zoom, bounds, updateViewport]);

  // 2. Lightweight HEAD check when app resumes from background to detect WordPress edits
  const checkForWordPressUpdates = useCallback(async () => {
    try {
      const baseUrl = process.env.EXPO_PUBLIC_GEOPOINT_BASE_URL;
      const endpoint = `${baseUrl}/wp-json/geopoint-studio-federated-api/v1/get-all-features`;
      const token = await AuthVault.getToken();

      const res = await fetch(endpoint, {
        method: 'HEAD',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });

      const serverTag = res.headers.get('etag') || res.headers.get('last-modified');
      const localTag = appStateStorage.getString(LAST_ETAG_KEY);

      if (serverTag && serverTag !== localTag) {
        appStateStorage.set(LAST_ETAG_KEY, serverTag);
        await syncSpatialLayers(true);
      }
    } catch {
      // Offline: silently continue rendering cached layers
    }
  }, [syncSpatialLayers]);

  // 3. Initial hydration + foreground resume listener
  useEffect(() => {
    syncSpatialLayers(false);

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (appState.current.match(/inactive|background/) && nextState === 'active') {
        checkForWordPressUpdates();
      }
      appState.current = nextState;
    });

    return () => subscription.remove();
  }, [syncSpatialLayers, checkForWordPressUpdates]);

  return {
    layersData,
    allFeaturesData,
    isLoading,
    isSyncingBackground,
    refreshLayers: () => syncSpatialLayers(true),
  };
}
