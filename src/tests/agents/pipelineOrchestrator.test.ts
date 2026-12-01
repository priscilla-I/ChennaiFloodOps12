import { afterEach, describe, expect, it, vi } from 'vitest';
import { executeMultiAgentPipeline } from '../../agents/pipelineOrchestrator';
import { clearAssessmentCache } from '../../agents/damageAssessmentAgent';

describe('pipelineOrchestrator', () => {
  afterEach(() => {
    clearAssessmentCache();
    vi.restoreAllMocks();
  });

  it('executes all 5 agents sequentially and notifies stage callbacks', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          zoneId: 'z',
          severity: 'Major',
          confidence: 0.9,
          reasoning: 'Assessed via mocked Gemini',
          indicators: ['Waterlogging'],
          model: 'gemini-4-hydrogen',
        }),
      })
    );

    const stageUpdates = vi.fn();
    const result = await executeMultiAgentPipeline([], {
      useAi: true,
      callbacks: { onStageUpdate: stageUpdates },
    });

    expect(result.workflow).toHaveLength(5);
    expect(result.workflow.every((w) => w.status === 'completed')).toBe(true);
    expect(result.georefTargetPass).toBe(true);
    expect(result.meanGeorefErrorMetres).toBeLessThanOrEqual(10);
    expect(result.activityLog.length).toBeGreaterThanOrEqual(5);
    expect(stageUpdates).toHaveBeenCalled();
  });
});
