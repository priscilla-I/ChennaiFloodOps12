import { REGIONAL_RESPONSE_INVENTORY } from '../config/constants';
import { DispatchPlan, EmergencyFacility, PrioritizedZone } from '../types';
import { haversineDistanceMetres } from '../utils/geo';

/**
 * Finds the closest facility of a given type using Haversine distance.
 */
function findNearestFacility(
  lat: number,
  lng: number,
  facilities: EmergencyFacility[],
  type: 'shelter' | 'hospital'
): EmergencyFacility {
  const candidates = facilities.filter((f) => f.type === type);
  if (candidates.length === 0) {
    throw new Error(`No ${type} facilities configured.`);
  }

  let best = candidates[0];
  let bestDistance = haversineDistanceMetres(lat, lng, best.lat, best.lng);

  for (let i = 1; i < candidates.length; i += 1) {
    const candidate = candidates[i];
    const dist = haversineDistanceMetres(lat, lng, candidate.lat, candidate.lng);
    if (dist < bestDistance) {
      best = candidate;
      bestDistance = dist;
    }
  }

  return best;
}

/**
 * Agent 5: Dispatch/Response Agent.
 * Allocates boats, NDRF teams, and medical units by priority rank within regional inventory,
 * and computes shelter/hospital evacuation routes.
 */
export function runDispatchResponseAgent(
  prioritizedZones: PrioritizedZone[],
  facilities: EmergencyFacility[]
): DispatchPlan[] {
  let remainingBoats = REGIONAL_RESPONSE_INVENTORY.boats;
  let remainingTeams = REGIONAL_RESPONSE_INVENTORY.ndrfTeams;
  let remainingMedical = REGIONAL_RESPONSE_INVENTORY.medicalUnits;

  return prioritizedZones.map((zone) => {
    const desiredBoats =
      zone.severity === 'Destroyed'
        ? 8
        : zone.severity === 'Major'
          ? 4
          : zone.severity === 'Minor'
            ? 1
            : 0;
    const desiredTeams = zone.severity === 'Destroyed' ? 3 : zone.severity === 'Major' ? 2 : 1;
    const desiredMedical = zone.severity === 'Destroyed' ? 3 : zone.severity === 'Major' ? 2 : 1;

    const boatsAssigned = Math.min(desiredBoats, remainingBoats);
    const ndrfTeamsAssigned = Math.min(desiredTeams, remainingTeams);
    const medicalUnitsAssigned = Math.min(desiredMedical, remainingMedical);

    remainingBoats -= boatsAssigned;
    remainingTeams -= ndrfTeamsAssigned;
    remainingMedical -= medicalUnitsAssigned;

    const assignedShelter = findNearestFacility(
      zone.coordinates.lat,
      zone.coordinates.lng,
      facilities,
      'shelter'
    );
    const assignedHospital = findNearestFacility(
      zone.coordinates.lat,
      zone.coordinates.lng,
      facilities,
      'hospital'
    );

    const shelterDistanceKm = Number(
      (
        haversineDistanceMetres(
          zone.coordinates.lat,
          zone.coordinates.lng,
          assignedShelter.lat,
          assignedShelter.lng
        ) / 1000
      ).toFixed(2)
    );

    const midpointLat = Number(
      ((zone.coordinates.lat + assignedShelter.lat) / 2 + 0.0025).toFixed(6)
    );
    const midpointLng = Number(
      ((zone.coordinates.lng + assignedShelter.lng) / 2 - 0.002).toFixed(6)
    );

    const routeWaypoints: Array<[number, number]> = [
      [zone.coordinates.lat, zone.coordinates.lng],
      [midpointLat, midpointLng],
      [assignedShelter.lat, assignedShelter.lng],
    ];

    const speedKmPerMin = zone.severity === 'Destroyed' ? 0.22 : 0.35;
    const etaMinutes = Math.max(4, Math.round(shelterDistanceKm / speedKmPerMin));

    const actionSummary =
      zone.severity === 'None'
        ? 'Maintain drainage watch; no active evacuation required.'
        : `Deploy ${boatsAssigned} boats, ${ndrfTeamsAssigned} NDRF team(s), and ${medicalUnitsAssigned} medical unit(s) along ${shelterDistanceKm} km corridor to ${assignedShelter.name}.`;

    return {
      zoneId: zone.zoneId,
      zoneName: zone.zoneName,
      severity: zone.severity,
      priorityRank: zone.rank,
      boatsAssigned,
      ndrfTeamsAssigned,
      medicalUnitsAssigned,
      assignedShelter,
      assignedHospital,
      routeWaypoints,
      routeDistanceKm: shelterDistanceKm,
      etaMinutes,
      actionSummary,
    };
  });
}
