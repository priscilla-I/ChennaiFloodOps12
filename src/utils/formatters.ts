import { FloodSeverity, PipelineResult } from '../types';
import { sanitizeCsvCell } from './sanitization';

export interface SeverityDisplayMeta {
  label: FloodSeverity;
  badgeClass: string;
  highContrastClass: string;
  strokeColor: string;
  fillColor: string;
  shortDescription: string;
}

export const SEVERITY_META: Record<FloodSeverity, SeverityDisplayMeta> = {
  None: {
    label: 'None',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300',
    highContrastClass: 'bg-white text-black border-2 border-black',
    strokeColor: '#15803d',
    fillColor: '#22c55e',
    shortDescription: 'Drainage nominal; no inundation',
  },
  Minor: {
    label: 'Minor',
    badgeClass: 'bg-sky-50 text-sky-900 border-sky-300',
    highContrastClass: 'bg-yellow-200 text-black border-2 border-black',
    strokeColor: '#0369a1',
    fillColor: '#0ea5e9',
    shortDescription: 'Kerbside pooling <30 cm',
  },
  Major: {
    label: 'Major',
    badgeClass: 'bg-amber-50 text-amber-900 border-amber-400',
    highContrastClass: 'bg-amber-300 text-black border-2 border-black',
    strokeColor: '#b45309',
    fillColor: '#f59e0b',
    shortDescription: 'Roadway submerged 30–100 cm',
  },
  Destroyed: {
    label: 'Destroyed',
    badgeClass: 'bg-red-50 text-red-900 border-red-400',
    highContrastClass: 'bg-black text-yellow-300 border-2 border-yellow-300',
    strokeColor: '#b91c1c',
    fillColor: '#ef4444',
    shortDescription: 'Severe inundation >100 cm; urgent rescue',
  },
};

/**
 * Formats an ISO timestamp into readable Chennai local time (IST).
 */
export function formatTimestampIst(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
    timeZone: 'Asia/Kolkata',
  }).format(date);
}

/**
 * Serializes a complete pipeline result into a formula-safe CSV situation report.
 */
export function exportSituationReportCsv(result: PipelineResult): string {
  const headers = [
    'Priority Rank',
    'Ward',
    'Zone Name',
    'Basin',
    'Severity',
    'Confidence (%)',
    'Priority Score',
    'Water Depth (cm)',
    '24h Rainfall (mm)',
    'Estimated Lat',
    'Estimated Lng',
    'Georef Error (m)',
    'Within 10m Target',
    'Assigned Boats',
    'NDRF Teams',
    'Medical Units',
    'Nearest Shelter',
    'Nearest Hospital',
    'Route ETA (min)',
    'Assessment Engine',
  ];

  const rows = result.prioritizedZones.map((zone) => {
    const plan = result.dispatchPlans.find((d) => d.zoneId === zone.zoneId);
    return [
      zone.rank,
      zone.wardNumber,
      zone.zoneName,
      zone.basin,
      zone.severity,
      Math.round(zone.confidence * 100),
      zone.priorityScore,
      zone.waterDepthCm,
      zone.rainfallMm24h,
      zone.coordinates.lat,
      zone.coordinates.lng,
      zone.georefErrorMetres,
      zone.withinGeorefTarget ? 'PASS' : 'FAIL',
      plan?.boatsAssigned ?? 0,
      plan?.ndrfTeamsAssigned ?? 0,
      plan?.medicalUnitsAssigned ?? 0,
      plan?.assignedShelter.name ?? 'N/A',
      plan?.assignedHospital.name ?? 'N/A',
      plan?.etaMinutes ?? 0,
      zone.assessmentEngine,
    ]
      .map(sanitizeCsvCell)
      .join(',');
  });

  return [headers.map(sanitizeCsvCell).join(','), ...rows].join('\n');
}

/**
 * Serializes a pipeline result into pretty-printed JSON for download.
 */
export function exportSituationReportJson(result: PipelineResult): string {
  return JSON.stringify(
    {
      reportTitle: 'Chennai-FloodOps Situation Report',
      runId: result.runId,
      generatedAt: result.completedAtIso,
      georeferencingSummary: {
        meanErrorMetres: result.meanGeorefErrorMetres,
        targetMetres: result.georefTargetMetres,
        targetMet: result.georefTargetPass,
      },
      prioritizedZones: result.prioritizedZones,
      dispatchPlans: result.dispatchPlans,
    },
    null,
    2
  );
}
