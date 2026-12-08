// @/src/components/map/CustomMapPolygons.tsx
import { GeoJsonFeature } from '@/src/storage/useSpatialStore';
import { memo, useMemo } from 'react';
import { Polygon } from 'react-native-maps';
// import PolygonLabel from './PolygonLabel';
import { applyOpacityToColor } from '@/src/utils/SpatialStyleEngine';


export interface CustomMapPolygonsProps {
  id?: string | number;
  feature?: GeoJsonFeature;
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

interface ParsedPolygonShape {
  outerRing: LatLng[];
  holes: LatLng[][];
}


const CustomMapPolygons = memo(function CustomMapPolygons({
  id,
  feature,
  geometry,
  properties = {},
  layerName,
  selectedFeatureId,
  onSelectFeature,
}: CustomMapPolygonsProps) {
  const featureId = id ?? feature?.id ?? properties?.id;
  const isSelected = selectedFeatureId !== undefined && selectedFeatureId === featureId;

  // 1. Parse and memoize outer rings + inner holes ([lng, lat] -> { latitude, longitude })
  const polygonShapes = useMemo<ParsedPolygonShape[]>(() => {
    if (!geometry || (geometry.type !== 'Polygon' && geometry.type !== 'MultiPolygon')) {
      return [];
    }

    const rawPolygons =
      geometry.type === 'MultiPolygon'
        ? geometry.coordinates
        : [geometry.coordinates];

    return rawPolygons
      .map((rings: any[][]) => {
        const mappedRings: LatLng[][] = rings.map((ring) =>
          ring
            .map((coord) => ({
              latitude: parseFloat(coord[1]),
              longitude: parseFloat(coord[0]),
            }))
            .filter((pt) => !Number.isNaN(pt.latitude) && !Number.isNaN(pt.longitude))
        );

        const [outerRing = [], ...holes] = mappedRings;
        return {
          outerRing,
          holes: holes.filter((hole) => hole.length >= 3),
        };
      })
      .filter((shape: ParsedPolygonShape) => shape.outerRing.length >= 3);
  }, [geometry]);

  if (polygonShapes.length === 0) return null;

  // 2. Calculate cohesive layer stack order (Constituency -> Ward -> Forest)
  const targetLayer = `${layerName || ''} ${properties._layer || ''}`.toLowerCase();
  let calculatedZIndex = 1;

  if (targetLayer.includes('constituency')) {
    calculatedZIndex = 2; // Large structural baseline (Bottom Layer)
  } else if (targetLayer.includes('ward')) {
    calculatedZIndex = 3; // Sub-division boundaries (Middle Layer)
  } else if (targetLayer.includes('forest')) {
    calculatedZIndex = 4; // Specific physical land features (Top Layer)
  }

  if (isSelected) {
    calculatedZIndex = 50;
  }

  // 3. Extract style specifications from feature properties
  const rawStrokeColor = isSelected ? '#ef4444' : properties.style_stroke || '#0284c7';
  const strokeWidth =
    properties.style_strokeWidth !== undefined
      ? parseFloat(properties.style_strokeWidth)
      : isSelected
      ? 3
      : 2;
  const strokeOpacity =
    properties.style_strokeOpacity !== undefined ? parseFloat(properties.style_strokeOpacity) : 0.8;

  const rawFillColor = isSelected ? '#ef4444' : properties.style_fill || '#38bdf8';
  const fillOpacity =
    properties.style_fillOpacity !== undefined ? parseFloat(properties.style_fillOpacity) : 0.25;

  const strokeColor = applyOpacityToColor(rawStrokeColor, strokeOpacity);
  const fillColor = applyOpacityToColor(rawFillColor, fillOpacity);

  const handlePolygonPress = (e: any) => {
    e.stopPropagation?.();
    onSelectFeature?.(featureId ?? null, feature || { id: featureId, type: 'Feature', geometry, properties });
  };

  return (
    <>
      {polygonShapes.map((shape, idx) => (
        <Polygon
          key={`poly-${featureId ?? layerName}-part-${idx}`}
          coordinates={shape.outerRing}
          holes={shape.holes.length > 0 ? shape.holes : undefined}
          strokeColor={strokeColor}
          strokeWidth={strokeWidth}
          fillColor={fillColor}
          zIndex={calculatedZIndex}
          tappable={true}
          onPress={handlePolygonPress}
        />
      ))}

      {/* Render boundary label using the primary outer ring */}
      {/* <PolygonLabel
        paths={[polygonShapes[0].outerRing]}
        properties={properties}
        layerName={layerName}
      /> */}
    </>
  );
});

export default CustomMapPolygons;
