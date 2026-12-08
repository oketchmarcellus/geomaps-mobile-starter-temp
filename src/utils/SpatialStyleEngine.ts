// @/src/components/utils/spatialStyleEngine.ts
// Centralizes styling and selection highlight overrides for map points, lines, and polygons.

import { ViewStyle } from 'react-native';


export interface VectorStyleResult {
  strokeColor: string;
  strokeWeight: number;
  strokeOpacity: number;
  fillColor: string;
  fillOpacity: number;
  /** Pre-blended rgba() string ready for react-native-maps strokeColor */
  nativeStrokeColor: string;
  /** Pre-blended rgba() string ready for react-native-maps fillColor */
  nativeFillColor: string;
  zIndex: number;
}

export interface PointStyleResult {
  size: number;
  primaryColor: string;
  isSelected: boolean;
  shadowStyle: ViewStyle;
}

// Converts a hex color (#RGB, #RRGGBB, or #RRGGBBAA) + opacity (0–1) into an rgba() string for react-native-maps
export function applyOpacityToColor(color: string, opacity: number): string {
  if (typeof color !== 'string' || !color.startsWith('#')) return color;

  const safeOpacity = Math.max(0, Math.min(1, Number.isFinite(opacity) ? opacity : 1));
  const cleanHex = color.replace('#', '');

  const fullHex =
    cleanHex.length === 3
      ? cleanHex
          .split('')
          .map((c) => c + c)
          .join('')
      : cleanHex.slice(0, 6);

  if (fullHex.length !== 6) return color;

  const r = parseInt(fullHex.substring(0, 2), 16);
  const g = parseInt(fullHex.substring(2, 4), 16);
  const b = parseInt(fullHex.substring(4, 6), 16);

  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return color;
  return `rgba(${r}, ${g}, ${b}, ${safeOpacity})`;
}

// Calculates stroke, fill, and z-index stacking styles for LineStrings and Polygons
export function getVectorStyles(
  properties: Record<string, any> = {},
  isSelected = false
): VectorStyleResult {
  const baseStrokeColor = properties.style_stroke || '#0284c7';
  const baseStrokeWidth =
    properties.style_strokeWidth !== undefined ? parseFloat(properties.style_strokeWidth) : 2;
  const baseStrokeOpacity =
    properties.style_strokeOpacity !== undefined ? parseFloat(properties.style_strokeOpacity) : 0.8;
  const baseFillColor = properties.style_fill || '#38bdf8';
  const baseFillOpacity =
    properties.style_fillOpacity !== undefined ? parseFloat(properties.style_fillOpacity) : 0.25;

  // Cohesive boundary stack order (Constituency -> Ward -> Forest)
  let baseZIndex = 1;
  const layerString = String(properties._layer || '').toLowerCase();
  if (layerString.includes('constituency')) baseZIndex = 2;
  if (layerString.includes('ward')) baseZIndex = 3;
  if (layerString.includes('forest')) baseZIndex = 4;

  if (isSelected) {
    const strokeColor = '#ef4444';
    const strokeOpacity = 1.0;
    const fillOpacity = Math.min(baseFillOpacity + 0.3, 0.9);

    return {
      strokeColor,
      strokeWeight: baseStrokeWidth + 4,
      strokeOpacity,
      fillColor: baseFillColor,
      fillOpacity,
      nativeStrokeColor: applyOpacityToColor(strokeColor, strokeOpacity),
      nativeFillColor: applyOpacityToColor(baseFillColor, fillOpacity),
      zIndex: 9999,
    };
  }

  return {
    strokeColor: baseStrokeColor,
    strokeWeight: baseStrokeWidth,
    strokeOpacity: baseStrokeOpacity,
    fillColor: baseFillColor,
    fillOpacity: baseFillOpacity,
    nativeStrokeColor: applyOpacityToColor(baseStrokeColor, baseStrokeOpacity),
    nativeFillColor: applyOpacityToColor(baseFillColor, baseFillOpacity),
    zIndex: baseZIndex,
  };
}

// Calculates icon size, tint color, and native drop shadow for Point markers
export function getPointStyles(
  properties: Record<string, any> = {},
  isSelected = false
): PointStyleResult {
  const baseColor = properties.style_color || properties.style_stroke || '#0284c7';

  if (isSelected) {
    return {
      size: 32,
      primaryColor: '#ef4444',
      isSelected: true,
      shadowStyle: {
        shadowColor: '#ef4444',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.5,
        shadowRadius: 6,
        elevation: 6,
      },
    };
  }

  return {
    size: 24,
    primaryColor: baseColor,
    isSelected: false,
    shadowStyle: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.3,
      shadowRadius: 2,
      elevation: 3,
    },
  };
}
