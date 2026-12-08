// @/src/components/map/MapLayerRenderer.tsx
import { GeoJsonFeature, SpatialLayersMap } from '@/src/storage/useSpatialStore';
import { useMemo } from 'react';

import CustomMapLines from './CustomMapLines';
import CustomMapPoints from './CustomMapPoints';
import CustomMapPolygons from './CustomMapPolygons';
// import AgentMapMarkers from './AgentMapMarkers';

export interface MapLayerRendererProps {
  layersData: SpatialLayersMap;
  currentZoom: number;
  selectedFeatureId?: string | number | null;
  onSelectFeature?: (id: string | number | null, feature?: GeoJsonFeature | null) => void;
  focusedAgent?: any | null;
  showAllLiveAgents?: boolean;
  onSelectAgent?: (agent: any) => void;
}

export default function MapLayerRenderer({
  layersData,
  currentZoom,
  selectedFeatureId = null,
  onSelectFeature,
  focusedAgent = null,
  showAllLiveAgents = false,
  onSelectAgent,
}: MapLayerRendererProps) {
  const showIcons = currentZoom >= 11;

  // Keep useMemo above any conditional return to obey React's Rules of Hooks
  const renderedLayers = useMemo(() => {
    if (!layersData || Object.keys(layersData).length === 0) return null;

    return Object.keys(layersData).map((layerName) => {
      const layerCollection = layersData[layerName];

      return layerCollection?.features?.map((feature, index) => {
        const { geometry, properties } = feature;
        if (!geometry || !geometry.coordinates) return null;

        // Fallback key if a feature lacks a top-level id
        const featureId = feature.id ?? properties?.id ?? `${layerName}-${index}`;
        const type = geometry.type;

        // GEOMETRY TYPE A: POINT MARKERS
        if (type === 'Point') {
          return (
            <CustomMapPoints
              key={`point-${featureId}`}
              id={featureId}
              feature={feature}
              geometry={geometry}
              properties={properties}
              layerName={layerName}
              showIcons={showIcons}
              selectedFeatureId={selectedFeatureId}
              onSelectFeature={onSelectFeature}
            />
          );
        }

        // GEOMETRY TYPE B: BOUNDARY POLYGONS (supports Polygon & MultiPolygon)
        if (type === 'Polygon' || type === 'MultiPolygon') {
          return (
            <CustomMapPolygons
              key={`poly-${featureId}`}
              id={featureId}
              feature={feature}
              geometry={geometry}
              properties={properties}
              layerName={layerName}
              selectedFeatureId={selectedFeatureId}
              onSelectFeature={onSelectFeature}
            />
          );
        }

        // GEOMETRY TYPE C: INFRASTRUCTURE LINES (supports LineString & MultiLineString)
        if (type === 'LineString' || type === 'MultiLineString') {
          return (
            <CustomMapLines
              key={`line-${featureId}`}
              id={featureId}
              feature={feature}
              geometry={geometry}
              properties={properties}
              layerName={layerName}
              selectedFeatureId={selectedFeatureId}
              onSelectFeature={onSelectFeature}
            />
          );
        }

        return null;
      });
    });
  }, [layersData, showIcons, selectedFeatureId, onSelectFeature]);

  return (
    <>
      {renderedLayers}
      {/* <AgentMapMarkers
        focusedAgent={focusedAgent}
        showAllLiveAgents={showAllLiveAgents}
        onSelectAgent={onSelectAgent}
      /> */}
    </>
  );
}
