import { describe, expect, it } from 'vitest';
import { runDispatchResponseAgent } from '../../agents/dispatchResponseAgent';
import { CHENNAI_FACILITIES, REGIONAL_RESPONSE_INVENTORY } from '../../config/constants';
import { PrioritizedZone } from '../../types';

const SAMPLE_RANKED: PrioritizedZone[] = [
  {
    zoneId: 'zone-mudichur',
    wardNumber: 166,
    zoneName: 'Mudichur',
    basin: 'Adyar',
    rank: 1,
    priorityScore: 90,
    severity: 'Destroyed',
    confidence: 0.92,
    assessmentEngine: 'gemini',
    reasoning: 'Severe flooding',
    indicators: [],
    rainfallMm24h: 204,
    waterDepthCm: 146,
    populationDensityPerSqKm: 16400,
    vulnerableFacilities: { hospitals: 2, schools: 5, substations: 2 },
    coordinates: { lat: 12.9128, lng: 80.0715 },
    georefErrorMetres: 1.8,
    withinGeorefTarget: true,
    imagerySource: 'Cartosat-3',
  },
  {
    zoneId: 'zone-adyar',
    wardNumber: 175,
    zoneName: 'Adyar',
    basin: 'Adyar',
    rank: 2,
    priorityScore: 15,
    severity: 'None',
    confidence: 0.9,
    assessmentEngine: 'rule-based-fallback',
    reasoning: 'Clear drainage',
    indicators: [],
    rainfallMm24h: 50,
    waterDepthCm: 4,
    populationDensityPerSqKm: 22900,
    vulnerableFacilities: { hospitals: 3, schools: 5, substations: 1 },
    coordinates: { lat: 13.0012, lng: 80.2565 },
    georefErrorMetres: 1.2,
    withinGeorefTarget: true,
    imagerySource: 'Sentinel-2',
  },
];

describe('DispatchResponseAgent', () => {
  it('allocates resources within regional limits and assigns nearest shelter and hospital', () => {
    const plans = runDispatchResponseAgent(SAMPLE_RANKED, CHENNAI_FACILITIES);
    expect(plans).toHaveLength(2);
    expect(plans[0].boatsAssigned).toBe(8);
    expect(plans[0].assignedShelter.type).toBe('shelter');
    expect(plans[0].assignedHospital.type).toBe('hospital');
    expect(plans[0].routeWaypoints.length).toBeGreaterThanOrEqual(2);
    expect(plans[1].boatsAssigned).toBe(0);

    const totalBoats = plans.reduce((acc, p) => acc + p.boatsAssigned, 0);
    expect(totalBoats).toBeLessThanOrEqual(REGIONAL_RESPONSE_INVENTORY.boats);
  });
});
