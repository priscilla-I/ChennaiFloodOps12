import { describe, expect, it } from 'vitest';
import {
  exportSituationReportCsv,
  exportSituationReportJson,
  formatTimestampIst,
} from '../../utils/formatters';
import { CHENNAI_FACILITIES } from '../../config/constants';
import { PipelineResult } from '../../types';

const MOCK_RESULT: PipelineResult = {
  runId: 'RUN-TEST1',
  completedAtIso: '2026-11-30T12:00:00.000Z',
  meanGeorefErrorMetres: 2.15,
  georefTargetMetres: 10,
  georefTargetPass: true,
  usedFallbackForAnyZone: false,
  workflow: [],
  prioritizedZones: [
    {
      zoneId: 'zone-velachery',
      wardNumber: 178,
      zoneName: 'Velachery',
      basin: 'Adyar',
      rank: 1,
      priorityScore: 88.5,
      severity: 'Destroyed',
      confidence: 0.92,
      assessmentEngine: 'gemini',
      reasoning: 'Deep inundation',
      indicators: ['118 cm depth'],
      rainfallMm24h: 186,
      waterDepthCm: 118,
      populationDensityPerSqKm: 24800,
      vulnerableFacilities: { hospitals: 3, schools: 6, substations: 2 },
      coordinates: { lat: 12.9756, lng: 80.2207 },
      georefErrorMetres: 2.15,
      withinGeorefTarget: true,
      imagerySource: 'Sentinel-2',
    },
  ],
  dispatchPlans: [
    {
      zoneId: 'zone-velachery',
      zoneName: 'Velachery',
      severity: 'Destroyed',
      priorityRank: 1,
      boatsAssigned: 8,
      ndrfTeamsAssigned: 3,
      medicalUnitsAssigned: 3,
      assignedShelter: CHENNAI_FACILITIES[0],
      assignedHospital: CHENNAI_FACILITIES[4],
      routeWaypoints: [
        [12.9756, 80.2207],
        [12.9815, 80.218],
      ],
      routeDistanceKm: 0.72,
      etaMinutes: 4,
      actionSummary: 'Deploy 8 boats',
    },
  ],
  facilities: CHENNAI_FACILITIES,
  activityLog: [],
};

describe('formatter utilities', () => {
  it('exports formula-safe CSV situation report', () => {
    const csv = exportSituationReportCsv(MOCK_RESULT);
    expect(csv).toContain('"Priority Rank"');
    expect(csv).toContain('"Velachery"');
    expect(csv).toContain('"Destroyed"');
  });

  it('exports valid JSON situation report with georeferencing summary', () => {
    const json = exportSituationReportJson(MOCK_RESULT);
    const parsed = JSON.parse(json) as {
      runId: string;
      georeferencingSummary: { meanErrorMetres: number; targetMet: boolean };
    };
    expect(parsed.runId).toBe('RUN-TEST1');
    expect(parsed.georeferencingSummary.meanErrorMetres).toBe(2.15);
    expect(parsed.georeferencingSummary.targetMet).toBe(true);
  });

  it('formats ISO timestamps into IST and handles invalid inputs gracefully', () => {
    expect(formatTimestampIst('2026-11-30T12:00:00.000Z')).toMatch(/\d{2}:\d{2}:\d{2}/);
    expect(formatTimestampIst('not-a-date')).toBe('not-a-date');
  });
});
