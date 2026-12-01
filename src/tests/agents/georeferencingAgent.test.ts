import { describe, expect, it } from 'vitest';
import { runGeoreferencingAgent } from '../../agents/georeferencingAgent';
import { SAMPLE_CHENNAI_ZONES, TARGET_GEOREF_ERROR_M } from '../../config/constants';

describe('GeoreferencingAgent', () => {
  it('converts pixel centroids to WGS84 coordinates within <=10 m mean error target', () => {
    const output = runGeoreferencingAgent(SAMPLE_CHENNAI_ZONES);
    expect(output.results).toHaveLength(SAMPLE_CHENNAI_ZONES.length);
    expect(output.meanErrorMetres).toBeLessThanOrEqual(TARGET_GEOREF_ERROR_M);
    expect(output.targetMet).toBe(true);
    for (const r of output.results) {
      expect(r.gcpCount).toBeGreaterThanOrEqual(3);
      expect(r.withinTarget).toBe(true);
    }
  });
});
