import { describe, expect, it } from 'vitest';
import { runDataIngestionAgent } from '../../agents/dataIngestionAgent';
import { SAMPLE_CHENNAI_ZONES } from '../../config/constants';

describe('DataIngestionAgent', () => {
  it('loads default Chennai sample zones cleanly', () => {
    const records = runDataIngestionAgent();
    expect(records).toHaveLength(SAMPLE_CHENNAI_ZONES.length);
    expect(records.map((r) => r.zoneName)).toContain('Velachery');
    expect(records.map((r) => r.zoneName)).toContain('Mudichur');
  });

  it('prepends validated user-uploaded zone telemetry', () => {
    const records = runDataIngestionAgent([
      {
        zoneName: 'Saidapet',
        wardNumber: 170,
        basin: 'Adyar Riverfront',
        imagerySource: 'UAV Survey',
        rainfallMm24h: 155,
        waterDepthCm: 75,
        ndwiScore: 0.62,
        fieldObservation: 'Heavy flooding near Maraimalai Adigal bridge approach.',
      },
    ]);
    expect(records).toHaveLength(SAMPLE_CHENNAI_ZONES.length + 1);
    expect(records[0].zoneName).toBe('Saidapet');
    expect(records[0].groundControlPoints).toHaveLength(3);
  });
});
