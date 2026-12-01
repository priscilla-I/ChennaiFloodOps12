import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  classifyFloodRuleBased,
  clearAssessmentCache,
  runDamageAssessmentAgent,
} from '../../agents/damageAssessmentAgent';
import { SAMPLE_CHENNAI_ZONES } from '../../config/constants';
import { IngestedZoneRecord } from '../../types';

describe('DamageAssessmentAgent', () => {
  afterEach(() => {
    clearAssessmentCache();
    vi.restoreAllMocks();
  });

  it('classifies Destroyed, Major, Minor, and None deterministically in fallback mode', () => {
    const base: IngestedZoneRecord = { ...SAMPLE_CHENNAI_ZONES[0] };

    expect(classifyFloodRuleBased({ ...base, waterDepthCm: 120, ndwiScore: 0.8 }).severity).toBe(
      'Destroyed'
    );
    expect(
      classifyFloodRuleBased({ ...base, waterDepthCm: 75, ndwiScore: 0.55, rainfallMm24h: 150 })
        .severity
    ).toBe('Major');
    expect(
      classifyFloodRuleBased({ ...base, waterDepthCm: 25, ndwiScore: 0.35, rainfallMm24h: 90 })
        .severity
    ).toBe('Minor');
    expect(
      classifyFloodRuleBased({ ...base, waterDepthCm: 5, ndwiScore: 0.1, rainfallMm24h: 20 })
        .severity
    ).toBe('None');
  });

  it('uses mocked Gemini API proxy and caches subsequent identical calls', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        zoneId: SAMPLE_CHENNAI_ZONES[0].id,
        severity: 'Destroyed',
        confidence: 0.95,
        reasoning: 'Subway submerged above 1 m.',
        indicators: ['High NDWI', 'Blocked arterial road'],
        model: 'gemini-4-hydrogen',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const first = await runDamageAssessmentAgent([SAMPLE_CHENNAI_ZONES[0]]);
    expect(first.fallbackReason).toBeUndefined();
    expect(first.assessments[0].engine).toBe('gemini');
    expect(first.assessments[0].cached).toBe(false);
    expect(first.assessments[0].severity).toBe('Destroyed');

    const second = await runDamageAssessmentAgent([SAMPLE_CHENNAI_ZONES[0]]);
    expect(second.assessments[0].cached).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('falls back to rule-based classification when Gemini API fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 503,
        json: async () => ({ error: 'Gemini service unavailable', code: 'AI_UNAVAILABLE' }),
      })
    );

    const res = await runDamageAssessmentAgent([SAMPLE_CHENNAI_ZONES[0]]);
    expect(res.fallbackReason).toContain('Gemini service unavailable');
    expect(res.assessments[0].engine).toBe('rule-based-fallback');
    expect(res.assessments[0].severity).toBe('Destroyed');
  });
});
