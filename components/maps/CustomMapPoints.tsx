// @/src/components/map/CustomMapPoints.tsx
import { GeoJsonFeature } from '@/src/storage/useSpatialStore';
import { memo, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Marker } from 'react-native-maps';

// Update these paths to match your mobile SVG icons & style engine
import { getPointStyles } from '@/src/utils/SpatialStyleEngine';
import CustomMapIcons from '../svgs/CustomMapIcons';

export interface CustomMapPointsProps {
  id: string | number;
  feature: GeoJsonFeature;
  geometry: GeoJsonFeature['geometry'];
  properties?: Record<string, any>;
  layerName: string;
  showIcons: boolean;
  selectedFeatureId?: string | number | null;
  onSelectFeature?: (id: string | number | null, feature?: GeoJsonFeature | null) => void;
}

const SCHOOL_KEYWORDS = ['school', 'education', 'academy', 'primary', 'secondary', 'college', 'university'];
const MEDICAL_KEYWORDS = ['hospital', 'medical', 'ward'];
const CLINIC_KEYWORDS = ['clinic', 'dispensary', 'health centre', 'health facility', 'fcailities'];
const TOWN_KEYWORDS = ['town', 'urban', 'center', 'centre', 'municipality', 'city', 'township'];
const MARKET_KEYWORDS = ['market', 'stall', 'trading', 'shopping', 'commercial', 'bazaar'];

function resolveIconType(combinedLayerMeta: string): 'school' | 'clinic' | 'hospital' | 'town' | 'market' | null {
  if (SCHOOL_KEYWORDS.some((kw) => combinedLayerMeta.includes(kw))) {
    return 'school';
  }

  if (MEDICAL_KEYWORDS.some((kw) => combinedLayerMeta.includes(kw)) && !combinedLayerMeta.includes('wards')) {
    return CLINIC_KEYWORDS.some((kw) => combinedLayerMeta.includes(kw)) ? 'clinic' : 'hospital';
  }

  if (TOWN_KEYWORDS.some((kw) => combinedLayerMeta.includes(kw))) {
    return 'town';
  }

  if (MARKET_KEYWORDS.some((kw) => combinedLayerMeta.includes(kw))) {
    return 'market';
  }

  return null;
}

const CustomMapPoints = memo(function CustomMapPoints({
  id,
  feature,
  geometry,
  properties = {},
  layerName,
  showIcons,
  selectedFeatureId,
  onSelectFeature,
}: CustomMapPointsProps) {
  const isSelected = selectedFeatureId === id;

  // Briefly allow native view snapshot updates when selection state changes, then freeze for 60fps panning
  const [tracksViewChanges, setTracksViewChanges] = useState(true);
  useEffect(() => {
    setTracksViewChanges(true);
    const timer = setTimeout(() => setTracksViewChanges(false), 250);
    return () => clearTimeout(timer);
  }, [isSelected, showIcons]);

  if (!showIcons) return null;

  // 1. Resolve coordinates (with fallback to properties.LAT / properties.LONG if geometry is near 0,0)
  const rawLng = Number(geometry.coordinates[0]);
  const rawLat = Number(geometry.coordinates[1]);
  const isGeomCorrupt = Math.abs(rawLng) < 0.1 && Math.abs(rawLat) < 0.1;

  const latVal = isGeomCorrupt && properties.LAT ? parseFloat(properties.LAT) : rawLat;
  const lngVal = isGeomCorrupt && properties.LONG ? parseFloat(properties.LONG) : rawLng;

  if (Number.isNaN(latVal) || Number.isNaN(lngVal)) return null;

  // 2. Resolve category icon type
  const dbLayerString = String(properties._layer || '').toLowerCase();
  const apiLayerString = String(layerName || '').toLowerCase();
  const iconType = resolveIconType(`${dbLayerString} | ${apiLayerString}`);

  if (!iconType) return null;

  const pointStyle = getPointStyles(properties, isSelected);

  const handleMarkerPress = (e: any) => {
    // Prevent tap from bubbling up to MapView's onPress (which logs empty map taps / deselects)
    e.stopPropagation?.();
    onSelectFeature?.(id, feature || { id, type: 'Feature', geometry, properties });
  };

  return (
    <Marker
      coordinate={{ latitude: latVal, longitude: lngVal }}
      title={properties.db_feature_name}
      anchor={{ x: 0.5, y: 0.5 }}
      zIndex={isSelected ? 9999 : 1}
      tracksViewChanges={tracksViewChanges}
      onPress={handleMarkerPress}
    >
      <View
        style={[
          styles.markerContainer,
          isSelected && styles.selectedRing,
        ]}
      >
        <CustomMapIcons
          type={iconType}
          size={pointStyle.size}
          primaryColor={pointStyle.primaryColor}
        />
      </View>
    </Marker>
  );
});

const styles = StyleSheet.create({
  markerContainer: {
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
  },
  selectedRing: {
    backgroundColor: 'rgba(239, 68, 68, 0.22)',
    borderWidth: 2,
    borderColor: '#ef4444',
  },
});

export default CustomMapPoints;
