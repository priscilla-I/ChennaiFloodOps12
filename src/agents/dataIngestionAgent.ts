import { SAMPLE_CHENNAI_ZONES } from '../config/constants';
import { IngestedZoneRecord, UploadedAssessmentInput } from '../types';
import { validateAssessmentInput } from '../utils/sanitization';

/**
 * Agent 1: Data Ingestion Agent.
 * Loads satellite/UAV/geodata streams for Greater Chennai and merges validated user uploads.
 */
export function runDataIngestionAgent(
  customUploads: UploadedAssessmentInput[] = []
): IngestedZoneRecord[] {
  const baseRecords = SAMPLE_CHENNAI_ZONES.map((zone) => ({
    ...zone,
    vulnerableFacilities: { ...zone.vulnerableFacilities },
    pixelCentroid: { ...zone.pixelCentroid },
    referenceCenter: { ...zone.referenceCenter },
    groundControlPoints: zone.groundControlPoints.map((g) => ({ ...g })),
  }));

  const normalizedUploads: IngestedZoneRecord[] = customUploads.map((raw, index) => {
    const clean = validateAssessmentInput(raw);
    const baseLat = 12.96 + (index % 5) * 0.022;
    const baseLng = 80.17 + (index % 4) * 0.021;

    return {
      id: `zone-upload-${clean.wardNumber}-${index + 1}`,
      wardNumber: clean.wardNumber,
      zoneName: clean.zoneName,
      basin: clean.basin,
      imagerySource: clean.imagerySource,
      capturedAtIso: new Date().toISOString(),
      rainfallMm24h: clean.rainfallMm24h,
      waterDepthCm: clean.waterDepthCm,
      ndwiScore: clean.ndwiScore,
      populationDensityPerSqKm: 19500,
      vulnerableFacilities: { hospitals: 2, schools: 4, substations: 1 },
      pixelCentroid: { x: 800, y: 600 },
      referenceCenter: { lat: baseLat, lng: baseLng },
      groundControlPoints: [
        {
          id: `gcp-up-${index}-1`,
          label: `${clean.zoneName} North Control`,
          pixelX: 770,
          pixelY: 576,
          truthLat: Number((baseLat + 0.0011).toFixed(6)),
          truthLng: Number((baseLng - 0.0009).toFixed(6)),
        },
        {
          id: `gcp-up-${index}-2`,
          label: `${clean.zoneName} South Control`,
          pixelX: 830,
          pixelY: 624,
          truthLat: Number((baseLat - 0.0011).toFixed(6)),
          truthLng: Number((baseLng + 0.0009).toFixed(6)),
        },
        {
          id: `gcp-up-${index}-3`,
          label: `${clean.zoneName} East Control`,
          pixelX: 842,
          pixelY: 584,
          truthLat: Number((baseLat + 0.0007).toFixed(6)),
          truthLng: Number((baseLng + 0.0013).toFixed(6)),
        },
      ],
      fieldObservation: clean.fieldObservation,
      imagePreviewDataUrl: clean.imagePreviewDataUrl,
    };
  });

  return [...normalizedUploads, ...baseRecords];
}
