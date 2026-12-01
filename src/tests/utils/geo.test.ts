import { describe, expect, it } from 'vitest';
import {
  calculateMeanErrorMetres,
  haversineDistanceMetres,
  transformPixelToWgs84,
} from '../../utils/geo';

describe('geo utilities', () => {
  it('computes zero distance for identical coordinates', () => {
    expect(haversineDistanceMetres(12.9756, 80.2207, 12.9756, 80.2207)).toBe(0);
  });

  it('computes accurate great-circle distance in metres between Chennai points', () => {
    const distance = haversineDistanceMetres(12.9756, 80.2207, 13.0012, 80.2565);
    expect(distance).toBeGreaterThan(4500);
    expect(distance).toBeLessThan(5100);
  });

  it('transforms pixel coordinates via Ground Control Points', () => {
    const gcps = [
      { id: '1', label: 'A', pixelX: 100, pixelY: 100, truthLat: 12.98, truthLng: 80.22 },
      { id: '2', label: 'B', pixelX: 200, pixelY: 200, truthLat: 12.97, truthLng: 80.23 },
    ];
    const result = transformPixelToWgs84(150, 150, gcps, { lat: 12.9, lng: 80.1 });
    expect(result.lat).toBeCloseTo(12.975, 4);
    expect(result.lng).toBeCloseTo(80.225, 4);
  });

  it('returns fallback center when fewer than two GCPs are available', () => {
    const fallback = { lat: 12.9756, lng: 80.2207 };
    expect(transformPixelToWgs84(500, 500, [], fallback)).toEqual(fallback);
  });

  it('calculates mean error metres and handles empty arrays', () => {
    expect(calculateMeanErrorMetres([])).toBe(0);
    expect(calculateMeanErrorMetres([4.2, 6.4, 7.4])).toBe(6);
  });
});
