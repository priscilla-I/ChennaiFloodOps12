import { requestDamageAssessment } from '../services/apiClient';
import { MemoryCache } from '../services/cacheService';
import { DamageAssessment, FloodSeverity, IngestedZoneRecord } from '../types';
import { toSafeErrorMessage } from '../utils/errors';

const assessmentCache = new MemoryCache<DamageAssessment>();

/**
 * Deterministic rule-based flood severity classifier used when Gemini API is unavailable.
 */
export function classifyFloodRuleBased(zone: IngestedZoneRecord): DamageAssessment {
  const depth = zone.waterDepthCm;
  const ndwi = zone.ndwiScore;
  const rain = zone.rainfallMm24h;

  let severity: FloodSeverity;
  let confidence: number;
  const indicators: string[] = [];

  if (depth >= 110 || (ndwi >= 0.72 && rain >= 180)) {
    severity = 'Destroyed';
    confidence = 0.91;
    indicators.push(`Standing water ${depth} cm (>110 cm threshold)`);
    indicators.push(`NDWI ${ndwi.toFixed(2)} indicates widespread inundation`);
  } else if (depth >= 60 || (ndwi >= 0.52 && rain >= 145)) {
    severity = 'Major';
    confidence = 0.87;
    indicators.push(`Arterial submergence ${depth} cm`);
    indicators.push(`24h rainfall ${rain} mm exceeds drainage capacity`);
  } else if (depth >= 20 || ndwi >= 0.3) {
    severity = 'Minor';
    confidence = 0.82;
    indicators.push(`Surface pooling ${depth} cm`);
    indicators.push(`Moderate NDWI moisture index ${ndwi.toFixed(2)}`);
  } else {
    severity = 'None';
    confidence = 0.89;
    indicators.push('Water depth within normal kerbside runoff limits');
  }

  return {
    zoneId: zone.id,
    severity,
    confidence,
    reasoning: `Rule-based fallback evaluated ${depth} cm water depth, ${rain} mm rainfall, and ${ndwi.toFixed(2)} NDWI.`,
    indicators,
    engine: 'rule-based-fallback',
    cached: false,
  };
}

/**
 * Builds a deterministic cache key for a zone's telemetry snapshot.
 */
function buildCacheKey(zone: IngestedZoneRecord): string {
  return [
    zone.id,
    zone.waterDepthCm,
    zone.rainfallMm24h,
    zone.ndwiScore.toFixed(2),
    zone.fieldObservation.slice(0, 60),
    zone.imagePreviewDataUrl ? 'with-img' : 'no-img',
  ].join('|');
}

/**
 * Clears the assessment cache (useful for explicit cache busting or tests).
 */
export function clearAssessmentCache(): void {
  assessmentCache.clear();
}

/**
 * Agent 2: Damage Assessment Agent.
 * Uses server-side Gemini multimodal/text inference with deterministic rule-based fallback on API failure.
 */
export async function runDamageAssessmentAgent(
  zones: IngestedZoneRecord[],
  options: { useAi?: boolean } = { useAi: true }
): Promise<{ assessments: DamageAssessment[]; fallbackReason?: string }> {
  const results: DamageAssessment[] = [];
  let fallbackReason: string | undefined;

  for (const zone of zones) {
    const cacheKey = buildCacheKey(zone);
    const cached = assessmentCache.get(cacheKey);
    if (cached) {
      results.push({ ...cached, cached: true });
      continue;
    }

    if (options.useAi === false) {
      const ruleResult = classifyFloodRuleBased(zone);
      assessmentCache.set(cacheKey, ruleResult);
      results.push(ruleResult);
      continue;
    }

    try {
      let imageBase64: string | undefined;
      let imageMimeType: string | undefined;
      if (zone.imagePreviewDataUrl) {
        const match = /^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/.exec(zone.imagePreviewDataUrl);
        if (match) {
          imageMimeType = match[1];
          imageBase64 = match[2];
        }
      }

      const apiRes = await requestDamageAssessment({
        zoneId: zone.id,
        zoneName: zone.zoneName,
        imagerySource: zone.imagerySource,
        telemetrySummary: `Rainfall ${zone.rainfallMm24h} mm/24h, Water Depth ${zone.waterDepthCm} cm, NDWI ${zone.ndwiScore.toFixed(2)}. Observation: ${zone.fieldObservation}`,
        imageBase64,
        imageMimeType,
      });

      const assessment: DamageAssessment = {
        zoneId: zone.id,
        severity: apiRes.severity,
        confidence: apiRes.confidence,
        reasoning: apiRes.reasoning,
        indicators: apiRes.indicators,
        engine: 'gemini',
        cached: false,
      };
      assessmentCache.set(cacheKey, assessment);
      results.push(assessment);
    } catch (err) {
      fallbackReason = toSafeErrorMessage(err);
      const fallbackResult = classifyFloodRuleBased(zone);
      results.push(fallbackResult);
    }
  }

  return { assessments: results, fallbackReason };
}
