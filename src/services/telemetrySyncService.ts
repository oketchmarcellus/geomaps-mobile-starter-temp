// @/src/services/telemetrySyncService.ts
//Handles network transmission and uses drainHeatmapTaps(batchSize) so taps logged mid-request are preserved.
import { AppStorage, HeatmapTapEntry } from '@/src/storage/mmkvFiles/appStorage';
import { Platform } from 'react-native';

export async function syncAnalyticsToBackendServer(
  flatFeaturesList: any[] = []
): Promise<{ success: boolean; message: string }> {
  const localTaps = AppStorage.getHeatmapTaps();
  const batchSize = localTaps.length;

  if (batchSize === 0) {
    return { success: true, message: 'Local telemetry cache is clean.' };
  }

  try {
    const baseUrl = `${process.env.EXPO_PUBLIC_BIM_BASE_URL}/wp-json/bawbin-maps-mcaddon-federated-api/v1`;
    const sessionId = AppStorage.getRegisteredPushToken() || 'anonymous-session';
    const thresholdTolerance = 0.0001;

    const formattedLogs = localTaps.map((tap: HeatmapTapEntry) => {
      let solvedFid = tap.fid || '';

      if (!solvedFid && flatFeaturesList.length > 0) {
        const matchedAsset = flatFeaturesList.find((item) => {
          const meta = item.metadata || {};
          return (
            meta.lat &&
            meta.lng &&
            Math.abs(meta.lat - tap.latitude) < thresholdTolerance &&
            Math.abs(meta.lng - tap.longitude) < thresholdTolerance
          );
        });
        if (matchedAsset) solvedFid = matchedAsset.fid;
      }

      return {
        session_id: sessionId,
        interaction_type: 'map_tap',
        fid: solvedFid,
        data_source: 'companion_app',
        latitude: tap.latitude,
        longitude: tap.longitude,
        weight: tap.weight || 1,
        device_timestamp: tap.timestamp || Date.now(),
        device_platform: Platform.OS,
        user_email: null,
        user_display_name: null,
      };
    });

    const response = await fetch(`${baseUrl}/sync-map-telemetry`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ logs: formattedLogs }),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.message || 'Server rejected telemetry batch.');
    }

    // Safely drain only the exact items sent in this batch
    AppStorage.drainHeatmapTaps(batchSize);
    return { success: true, message: result.message };
  } catch (err: any) {
    console.warn('[TelemetrySync] Sync failed:', err);
    return { success: false, message: err.message || 'Network sync failed.' };
  }
}
