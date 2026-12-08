// @/src/components/maps/GeoMaps.tsx
import { useAllMapLayers } from '@/src/hooks/useAllMapLayers';
import { AppStorage } from '@/src/storage';
import { GeoJsonFeature, MapViewport, useSpatialStore } from '@/src/storage/useSpatialStore';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import MapView, { MapPressEvent, MapType, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import MapLayerRenderer from './MapLayerRenderer';

function regionToZoom(longitudeDelta: number): number {
  const safeDelta = Math.max(longitudeDelta, 0.0001);
  return Math.round(Math.log2(360 / safeDelta));
}

function regionToViewport(region: Region): MapViewport {
  const halfLat = region.latitudeDelta / 2;
  const halfLng = region.longitudeDelta / 2;
  return {
    zoom: regionToZoom(region.longitudeDelta),
    bounds: {
      north: region.latitude + halfLat,
      south: region.latitude - halfLat,
      east: region.longitude + halfLng,
      west: region.longitude - halfLng,
    },
  };
}

function getFeatureCenterCoordinate(feature: GeoJsonFeature | null): { latitude: number; longitude: number } | null {
  if (!feature?.geometry?.coordinates) return null;
  const { type, coordinates } = feature.geometry;

  if (type === 'Point') return { latitude: coordinates[1], longitude: coordinates[0] };
  if (type === 'LineString' && coordinates.length > 0) {
    const mid = coordinates[Math.floor(coordinates.length / 2)];
    return { latitude: mid[1], longitude: mid[0] };
  }
  if (type === 'Polygon' && coordinates[0]?.length > 0) {
    const first = coordinates[0][0];
    return { latitude: first[1], longitude: first[0] };
  }
  return null;
}

export interface GeoMapsProps {
  initialRegion?: Region;
  mapType?: MapType;
  selectedFeatureId?: string | number | null;
  selectedFeature?: GeoJsonFeature | null;
  onSelectFeature?: (id: string | number | null, feature?: GeoJsonFeature | null) => void;
  focusedAgent?: any | null;
  showAllLiveAgents?: boolean;
  onSelectAgent?: (agent: any) => void;
}

const DEFAULT_REGION: Region = {
  latitude: 0.2827,
  longitude: 34.7519,
  latitudeDelta: 0.08, // Adjust to ~0.45 to frame the wider Kakamega County
  longitudeDelta: 0.08,
};

export default function GeoMaps({
  initialRegion = DEFAULT_REGION,
  mapType = 'standard',
  selectedFeatureId: propSelectedFeatureId,
  selectedFeature: propSelectedFeature,
  onSelectFeature: propOnSelectFeature,
  focusedAgent = null,
  showAllLiveAgents = false,
  onSelectAgent,
}: GeoMapsProps) {
  const isMountedRef = useRef(false);
  const mapRef = useRef<MapView | null>(null);
  const [isMapReady, setIsMapReady] = useState(false);

  const [viewport, setViewport] = useState<MapViewport>(() => regionToViewport(initialRegion));
  const { layersData, isLoading, isSyncingBackground } = useAllMapLayers(viewport);

  const storeSelectedId = useSpatialStore((state) => state.selectedFeatureId);
  const storeSelectedFeature = useSpatialStore((state) => state.selectedFeature);
  const storeSelectFeature = useSpatialStore((state) => state.selectFeature);

  const activeFeatureId = propSelectedFeatureId !== undefined ? propSelectedFeatureId : storeSelectedId;
  const activeFeature = propSelectedFeature !== undefined ? propSelectedFeature : storeSelectedFeature;
  const handleSelect = propOnSelectFeature || storeSelectFeature;

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const coords = getFeatureCenterCoordinate(activeFeature);
    if (!mapRef.current || !isMapReady || !coords) return;
    mapRef.current.animateCamera({ center: coords, zoom: 16 }, { duration: 600 });
  }, [activeFeature, isMapReady]);

  useEffect(() => {
    if (!mapRef.current || !isMapReady || !focusedAgent) return;
    const lat = Number(focusedAgent.lat ?? focusedAgent.live_lat ?? focusedAgent.last_lat);
    const lng = Number(focusedAgent.lng ?? focusedAgent.live_lng ?? focusedAgent.last_lng);
    if (Number.isNaN(lat) || Number.isNaN(lng)) return;
    mapRef.current.animateCamera({ center: { latitude: lat, longitude: lng }, zoom: 16 }, { duration: 600 });
  }, [focusedAgent, isMapReady]);

  const handleMapPress = useCallback(
    (event: MapPressEvent) => {
      const { coordinate } = event.nativeEvent;
      if (!coordinate) return;
      AppStorage.logHeatmapTap(coordinate.latitude, coordinate.longitude);
      if (activeFeatureId !== null) handleSelect(null, null);
    },
    [activeFeatureId, handleSelect]
  );

  const handleRegionChangeComplete = useCallback((region: Region) => {
    if (!isMountedRef.current) return;
    setViewport(regionToViewport(region));
  }, []);

  return (
    <View style={styles.container}>
      {(isLoading || isSyncingBackground) && (
        <View style={styles.statusPill}>
          <ActivityIndicator size="small" color="#2563eb" />
          <Text style={styles.statusText}>
            {isLoading ? 'Loading map layers...' : 'Updating layers...'}
          </Text>
        </View>
      )}

      <MapView
        ref={mapRef}
        provider={PROVIDER_GOOGLE}
        style={styles.map}
        initialRegion={initialRegion}
        mapType={mapType}
        onMapReady={() => setIsMapReady(true)}
        onRegionChangeComplete={handleRegionChangeComplete}
        onPress={handleMapPress}
        loadingEnabled={true}
        minZoomLevel={isMapReady ? 10 : undefined}
      >
        {isMapReady && (
          <MapLayerRenderer
            layersData={layersData}
            currentZoom={viewport.zoom ?? 15}
            selectedFeatureId={activeFeatureId}
            onSelectFeature={handleSelect}
            focusedAgent={focusedAgent}
            showAllLiveAgents={showAllLiveAgents}
            onSelectAgent={onSelectAgent}
          />
        )}
      </MapView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, width: '100%', position: 'relative' },
  map: { width: '100%', height: '100%' },
  statusPill: {
    position: 'absolute',
    top: 14,
    left: 14,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ffffff',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    elevation: 4,
  },
  statusText: { fontSize: 12, fontWeight: '500', color: '#1e293b' },
});
