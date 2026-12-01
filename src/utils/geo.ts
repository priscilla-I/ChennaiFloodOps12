import { GroundControlPoint } from '../types';

const EARTH_RADIUS_M = 6_371_000;

/**
 * Converts degrees to radians.
 */
function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

/**
 * Computes great-circle Haversine distance between two WGS84 coordinates in metres.
 */
export function haversineDistanceMetres(
  latA: number,
  lngA: number,
  latB: number,
  lngB: number
): number {
  const dLat = toRadians(latB - latA);
  const dLng = toRadians(lngB - lngA);
  const sinHalfLat = Math.sin(dLat / 2);
  const sinHalfLng = Math.sin(dLng / 2);

  const a =
    sinHalfLat * sinHalfLat +
    Math.cos(toRadians(latA)) * Math.cos(toRadians(latB)) * sinHalfLng * sinHalfLng;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_M * c;
}

/**
 * Solves a local affine/least-squares pixel-to-WGS84 mapping from Ground Control Points
 * and transforms an image pixel coordinate into estimated (lat, lng).
 */
export function transformPixelToWgs84(
  pixelX: number,
  pixelY: number,
  gcps: GroundControlPoint[],
  fallbackCenter: { lat: number; lng: number }
): { lat: number; lng: number } {
  if (gcps.length < 2) {
    return fallbackCenter;
  }

  const meanPx = gcps.reduce((sum, g) => sum + g.pixelX, 0) / gcps.length;
  const meanPy = gcps.reduce((sum, g) => sum + g.pixelY, 0) / gcps.length;
  const meanLat = gcps.reduce((sum, g) => sum + g.truthLat, 0) / gcps.length;
  const meanLng = gcps.reduce((sum, g) => sum + g.truthLng, 0) / gcps.length;

  let denomX = 0;
  let denomY = 0;
  let numLng = 0;
  let numLat = 0;

  for (const gcp of gcps) {
    const dx = gcp.pixelX - meanPx;
    const dy = gcp.pixelY - meanPy;
    denomX += dx * dx;
    denomY += dy * dy;
    numLng += dx * (gcp.truthLng - meanLng);
    numLat += dy * (gcp.truthLat - meanLat);
  }

  const scaleLngPerPx = denomX > 0 ? numLng / denomX : 0.000031;
  const scaleLatPerPy = denomY > 0 ? numLat / denomY : -0.000046;

  return {
    lat: Number((meanLat + (pixelY - meanPy) * scaleLatPerPy).toFixed(6)),
    lng: Number((meanLng + (pixelX - meanPx) * scaleLngPerPx).toFixed(6)),
  };
}

/**
 * Computes arithmetic mean error in metres across a list of positional residuals.
 */
export function calculateMeanErrorMetres(errorsMetres: number[]): number {
  if (errorsMetres.length === 0) {
    return 0;
  }
  const total = errorsMetres.reduce((acc, err) => acc + err, 0);
  return Number((total / errorsMetres.length).toFixed(2));
}
