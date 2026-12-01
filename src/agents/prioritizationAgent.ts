import { SEVERITY_WEIGHTS } from '../config/constants';
import {
  DamageAssessment,
  GeoreferenceResult,
  IngestedZoneRecord,
  PrioritizedZone,
} from '../types';

/**
 * Computes composite urgency score from severity, population density, and vulnerable facilities.
 */
export function computeZonePriorityScore(
  zone: IngestedZoneRecord,
  assessment: DamageAssessment
): number {
  const severityScore = SEVERITY_WEIGHTS[assessment.severity] * 0.55;
  const densityNormalized = Math.min(100, (zone.populationDensityPerSqKm / 26000) * 100);
  const densityScore = densityNormalized * 0.25;

  const facilityPoints =
    zone.vulnerableFacilities.hospitals * 15 +
    zone.vulnerableFacilities.schools * 6 +
    zone.vulnerableFacilities.substations * 10;
  const facilityScore = Math.min(100, facilityPoints) * 0.2;

  return Number((severityScore + densityScore + facilityScore).toFixed(1));
}

/**
 * Agent 4: Prioritization Agent.
 * Merges ingestion, assessment, and georeferencing outputs, then ranks zones by urgency.
 */
export function runPrioritizationAgent(
  zones: IngestedZoneRecord[],
  assessments: DamageAssessment[],
  georefs: GeoreferenceResult[]
): PrioritizedZone[] {
  const assessmentMap = new Map(assessments.map((a) => [a.zoneId, a]));
  const georefMap = new Map(georefs.map((g) => [g.zoneId, g]));

  const unsorted = zones.map((zone) => {
    const assessment = assessmentMap.get(zone.id);
    const georef = georefMap.get(zone.id);
    if (!assessment || !georef) {
      throw new Error(`Missing upstream agent output for zone ${zone.id}`);
    }

    return {
      zoneId: zone.id,
      wardNumber: zone.wardNumber,
      zoneName: zone.zoneName,
      basin: zone.basin,
      rank: 0,
      priorityScore: computeZonePriorityScore(zone, assessment),
      severity: assessment.severity,
      confidence: assessment.confidence,
      assessmentEngine: assessment.engine,
      reasoning: assessment.reasoning,
      indicators: assessment.indicators,
      rainfallMm24h: zone.rainfallMm24h,
      waterDepthCm: zone.waterDepthCm,
      populationDensityPerSqKm: zone.populationDensityPerSqKm,
      vulnerableFacilities: zone.vulnerableFacilities,
      coordinates: {
        lat: georef.estimatedLat,
        lng: georef.estimatedLng,
      },
      georefErrorMetres: georef.errorMetres,
      withinGeorefTarget: georef.withinTarget,
      imagerySource: zone.imagerySource,
    };
  });

  unsorted.sort((a, b) => b.priorityScore - a.priorityScore);
  return unsorted.map((item, idx) => ({ ...item, rank: idx + 1 }));
}
