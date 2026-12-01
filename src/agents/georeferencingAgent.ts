import { TARGET_GEOREF_ERROR_M } from '../config/constants';
import { GeoreferenceResult, IngestedZoneRecord } from '../types';
import {
  calculateMeanErrorMetres,
  haversineDistanceMetres,
  transformPixelToWgs84,
} from '../utils/geo';

/**
 * Agent 3: Georeferencing Agent.
 * Converts UAV/satellite pixel centroids to WGS84 lat/lng coordinates via Ground Control Points
 * and computes positional residual error in metres against the <=10 m accuracy target.
 */
export function runGeoreferencingAgent(zones: IngestedZoneRecord[]): {
  results: GeoreferenceResult[];
  meanErrorMetres: number;
  targetMet: boolean;
} {
  const results: GeoreferenceResult[] = zones.map((zone) => {
    const estimated = transformPixelToWgs84(
      zone.pixelCentroid.x,
      zone.pixelCentroid.y,
      zone.groundControlPoints,
      zone.referenceCenter
    );

    const errorMetres = Number(
      haversineDistanceMetres(
        estimated.lat,
        estimated.lng,
        zone.referenceCenter.lat,
        zone.referenceCenter.lng
      ).toFixed(2)
    );

    return {
      zoneId: zone.id,
      estimatedLat: estimated.lat,
      estimatedLng: estimated.lng,
      truthLat: zone.referenceCenter.lat,
      truthLng: zone.referenceCenter.lng,
      errorMetres,
      withinTarget: errorMetres <= TARGET_GEOREF_ERROR_M,
      gcpCount: zone.groundControlPoints.length,
    };
  });

  const meanErrorMetres = calculateMeanErrorMetres(results.map((r) => r.errorMetres));

  return {
    results,
    meanErrorMetres,
    targetMet: meanErrorMetres <= TARGET_GEOREF_ERROR_M,
  };
}
