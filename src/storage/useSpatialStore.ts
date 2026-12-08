// @/src/storage/useSpatialStore.ts
import { AuthVault, SpatialFileCache } from '@/src/storage';
import { create } from 'zustand';

export interface GeoJsonFeature {
  id?: string | number;
  type: 'Feature';
  geometry: {
    type: 'Point' | 'LineString' | 'Polygon' | 'MultiPoint' | 'MultiLineString' | 'MultiPolygon';
    coordinates: any;
  };
  properties?: {
    id?: string | number;
    minZoom?: number;
    maxZoom?: number;
    [key: string]: any;
  };
}

export interface GeoJsonFeatureCollection {
  type: 'FeatureCollection';
  features: GeoJsonFeature[];
  [key: string]: any;
}

export type SpatialLayersMap = Record<string, GeoJsonFeatureCollection>;

export interface MapViewport {
  zoom?: number;
  bounds?: {
    north: number;
    south: number;
    east: number;
    west: number;
  } | null;
}

// Helper: Checks if a GeoJSON geometry intersects or falls within the current map bounds
function isGeometryInBounds(
  geometry: GeoJsonFeature['geometry'],
  bounds: NonNullable<MapViewport['bounds']>
): boolean {
  if (!geometry || !geometry.coordinates) return true;

  const checkCoord = ([lng, lat]: [number, number]) =>
    lat >= bounds.south &&
    lat <= bounds.north &&
    lng >= bounds.west &&
    lng <= bounds.east;

  switch (geometry.type) {
    case 'Point':
      return checkCoord(geometry.coordinates);
    case 'LineString':
    case 'MultiPoint':
      return geometry.coordinates.some(checkCoord);
    case 'Polygon':
    case 'MultiLineString':
      return geometry.coordinates.some((ring: any[]) => ring.some(checkCoord));
    case 'MultiPolygon':
      return geometry.coordinates.some((poly: any[][]) =>
        poly.some((ring: any[]) => ring.some(checkCoord))
      );
    default:
      return true;
  }
}

// Helper: Filters the full GeoJSON dictionary by zoom & bounding box locally in RAM
function filterLayersByViewport(
  allData: SpatialLayersMap,
  viewport?: MapViewport
): SpatialLayersMap {
  if (!allData || Object.keys(allData).length === 0) return {};

  const zoom = viewport?.zoom ?? 10;
  const bounds = viewport?.bounds ?? null;
  const filtered: SpatialLayersMap = {};

  Object.entries(allData).forEach(([layerName, collection]) => {
    if (!collection?.features) {
      filtered[layerName] = collection;
      return;
    }

    filtered[layerName] = {
      ...collection,
      features: collection.features.filter((feature) => {
        const props = feature.properties || {};
        if (typeof props.minZoom === 'number' && zoom < props.minZoom) return false;
        if (typeof props.maxZoom === 'number' && zoom > props.maxZoom) return false;
        if (bounds && !isGeometryInBounds(feature.geometry, bounds)) return false;
        return true;
      }),
    };
  });

  return filtered;
}

interface SpatialStoreState {
  // Full offline-cached GeoJSON dictionary (used by Search, Manifest & Telemetry)
  allFeaturesData: SpatialLayersMap;
  // Viewport-filtered GeoJSON dictionary (used by GenericGeoMap)
  layersData: SpatialLayersMap;

  isLoading: boolean;
  isSyncingBackground: boolean;
  activeViewport: MapViewport | undefined;

  // Shared feature selection state
  selectedFeatureId: string | number | null;
  selectedFeature: GeoJsonFeature | null;

  // Actions
  syncSpatialLayers: (forceRefresh?: boolean) => Promise<void>;
  updateViewport: (viewport: MapViewport) => void;
  selectFeature: (id: string | number | null, featureObject?: GeoJsonFeature | null) => void;
}

export const useSpatialStore = create<SpatialStoreState>((set, get) => ({
  allFeaturesData: {},
  layersData: {},
  isLoading: true,
  isSyncingBackground: false,
  activeViewport: undefined,

  selectedFeatureId: null,
  selectedFeature: null,

  selectFeature: (id, featureObject = null) => {
    set({
      selectedFeatureId: id ?? null,
      selectedFeature: featureObject ?? null,
    });
  },

  // Updates viewport-filtered layers instantaneously in memory (< 2ms)
  updateViewport: (viewport) => {
    const { allFeaturesData } = get();
    set({
      activeViewport: viewport,
      layersData: filterLayersByViewport(allFeaturesData, viewport),
    });
  },

  // Stale-While-Revalidate loader backed by SpatialFileCache
  syncSpatialLayers: async (forceRefresh = false) => {
    if (get().isSyncingBackground) return;

    // 1. Hydrate immediately from disk if available (unless forced)
    if (!forceRefresh && Object.keys(get().allFeaturesData).length === 0) {
      const cached = await SpatialFileCache.getWithStatus<SpatialLayersMap>();
      if (cached && cached.data) {
        set({
          allFeaturesData: cached.data,
          layersData: filterLayersByViewport(cached.data, get().activeViewport),
          isLoading: false,
        });
        if (!cached.isStale) return;
      }
    }

    // 2. Stream fresh GeoJSON dictionary from WordPress API to disk
    set({ isSyncingBackground: true });
    try {
      const baseUrl = process.env.EXPO_PUBLIC_GEOPOINT_BASE_URL;
      const endpoint = `${baseUrl}/wp-json/geopoint-studio-federated-api/v1/get-all-features`;
      const token = await AuthVault.getToken();

      const syncResult = await SpatialFileCache.syncFromApi(endpoint, token);

      if (syncResult.success) {
        const fresh = await SpatialFileCache.getWithStatus<SpatialLayersMap>();
        if (fresh && fresh.data) {
          set({
            allFeaturesData: fresh.data,
            layersData: filterLayersByViewport(fresh.data, get().activeViewport),
          });
        }
      }
    } finally {
      set({ isLoading: false, isSyncingBackground: false });
    }
  },
}));
