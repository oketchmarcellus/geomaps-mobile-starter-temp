// @/src/components/map/CustomMapLines.tsx
import { GeoJsonFeature } from '@/src/storage/useSpatialStore';
import { applyOpacityToColor, getVectorStyles } from '@/src/utils/SpatialStyleEngine';
import { memo, useMemo } from 'react';
import { Polyline } from 'react-native-maps';


export interface CustomMapLinesProps {
  id: string | number;
  feature: GeoJsonFeature;
  geometry: GeoJsonFeature['geometry'];
  properties?: Record<string, any>;
  layerName: string;
  selectedFeatureId?: string | number | null;
  onSelectFeature?: (id: string | number | null, feature?: GeoJsonFeature | null) => void;
}

interface LatLng {
  latitude: number;
  longitude: number;
}

const CustomMapLines = memo(function CustomMapLines({
  id,
  feature,
  geometry,
  properties = {},
  layerName,
  selectedFeatureId,
  onSelectFeature,
}: CustomMapLinesProps) {
  const featureId = id ?? feature?.id;
  const isSelected = selectedFeatureId !== undefined && selectedFeatureId === featureId;

  // 1. Parse and memoize coordinate segments ([lng, lat] -> { latitude, longitude })
  const linePaths = useMemo<LatLng[][]>(() => {
    if (!geometry || (geometry.type !== 'LineString' && geometry.type !== 'MultiLineString')) {
      return [];
    }

    const lineGroups: [number, number][][] =
      geometry.type === 'MultiLineString'
        ? geometry.coordinates
        : [geometry.coordinates];

    return lineGroups
      .map((coords) =>
        coords
          .map((coord) => ({
            latitude: parseFloat(String(coord[1])),
            longitude: parseFloat(String(coord[0])),
          }))
          .filter((pt) => !Number.isNaN(pt.latitude) && !Number.isNaN(pt.longitude))
      )
      .filter((path) => path.length >= 2);
  }, [geometry]);

  if (linePaths.length === 0) return null;

  // 2. Resolve layer zIndex and vector styles
  const targetLayer = `${layerName || ''} ${properties?._layer || ''}`.toLowerCase();
  let baseZIndex = 25;
  if (targetLayer.includes('river') || targetLayer.includes('stream')) {
    baseZIndex = 26;
  } else if (
    targetLayer.includes('road') ||
    targetLayer.includes('highway') ||
    targetLayer.includes('track')
  ) {
    baseZIndex = 27;
  }

  const vectorStyles = getVectorStyles(
    {
      ...properties,
      style_stroke: properties?.style_stroke || '#ea580c',
      style_strokeWidth: properties?.style_strokeWidth ?? 3,
      style_strokeOpacity: properties?.style_strokeOpacity ?? 0.85,
      _layer: targetLayer,
    },
    isSelected
  );

  const finalZIndex = isSelected ? vectorStyles.zIndex : baseZIndex;
  const resolvedStrokeColor = applyOpacityToColor(
    vectorStyles.strokeColor,
    vectorStyles.strokeOpacity ?? 0.85
  );

  const handleLinePress = (e: any) => {
    e.stopPropagation?.();
    onSelectFeature?.(featureId, feature || { id: featureId, type: 'Feature', geometry, properties });
  };

  return (
    <>
      {linePaths.map((coordinates, idx) => (
        <Polyline
          key={`line-${featureId}-seg-${idx}`}
          coordinates={coordinates}
          strokeColor={resolvedStrokeColor}
          strokeWidth={vectorStyles.strokeWeight}
          zIndex={finalZIndex}
          tappable={true}
          onPress={handleLinePress}
        />
      ))}
    </>
  );
});

export default CustomMapLines;
