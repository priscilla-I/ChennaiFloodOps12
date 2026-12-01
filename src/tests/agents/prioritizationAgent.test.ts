import { describe, expect, it } from 'vitest';
import { computeZonePriorityScore, runPrioritizationAgent } from '../../agents/prioritizationAgent';
import { SAMPLE_CHENNAI_ZONES } from '../../config/constants';
import { DamageAssessment, GeoreferenceResult } from '../../types';

describe('PrioritizationAgent', () => {
  it('ranks Destroyed high-density zones above Minor low-exposure zones', () => {
    const zones = [SAMPLE_CHENNAI_ZONES[4], SAMPLE_CHENNAI_ZONES[0]]; // Adyar then Velachery
    const assessments: DamageAssessment[] = [
      {
        zoneId: SAMPLE_CHENNAI_ZONES[4].id,
        severity: 'Minor',
        confidence: 0.85,
        reasoning: 'Minor pooling',
        indicators: [],
        engine: 'rule-based-fallback',
        cached: false,
      },
      {
        zoneId: SAMPLE_CHENNAI_ZONES[0].id,
        severity: 'Destroyed',
        confidence: 0.94,
        reasoning: 'Severe inundation',
        indicators: [],
        engine: 'rule-based-fallback',
        cached: false,
      },
    ];
    const georefs: GeoreferenceResult[] = zones.map((z) => ({
      zoneId: z.id,
      estimatedLat: z.referenceCenter.lat,
      estimatedLng: z.referenceCenter.lng,
      truthLat: z.referenceCenter.lat,
      truthLng: z.referenceCenter.lng,
      errorMetres: 1.5,
      withinTarget: true,
      gcpCount: 3,
    }));

    const ranked = runPrioritizationAgent(zones, assessments, georefs);
    expect(ranked[0].zoneName).toBe('Velachery');
    expect(ranked[0].rank).toBe(1);
    expect(ranked[1].zoneName).toBe('Adyar');
    expect(ranked[1].rank).toBe(2);
    expect(computeZonePriorityScore(zones[1], assessments[1])).toBeGreaterThan(
      computeZonePriorityScore(zones[0], assessments[0])
    );
  });

  it('throws when upstream assessment or georef record is missing', () => {
    expect(() => runPrioritizationAgent([SAMPLE_CHENNAI_ZONES[0]], [], [])).toThrow(
      /Missing upstream agent output/
    );
  });
});
