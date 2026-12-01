import { describe, expect, it } from 'vitest';
import {
  escapeHtml,
  sanitizeCsvCell,
  sanitizeText,
  validateAssessmentInput,
  validateImageFile,
} from '../../utils/sanitization';
import { FileValidationError, ValidationError } from '../../utils/errors';

describe('sanitization utilities', () => {
  it('escapes HTML characters to mitigate XSS', () => {
    expect(escapeHtml('<script>alert("xss")</script>')).toBe(
      '&lt;script&gt;alert(&quot;xss&quot;)&lt;&#x2F;script&gt;'
    );
  });

  it('strips control characters and trims length', () => {
    expect(sanitizeText('  Velachery\x00\x07 Ward  ', 14)).toBe('Velachery Ward');
  });

  it('neutralizes CSV spreadsheet formula injection', () => {
    expect(sanitizeCsvCell('=CMD("calc")')).toBe('"\'=CMD(""calc"")"');
    expect(sanitizeCsvCell('+1234')).toBe('"\'+1234"');
    expect(sanitizeCsvCell('Velachery')).toBe('"Velachery"');
  });

  it('validates allowed image MIME types and size limits', () => {
    expect(() =>
      validateImageFile({ type: 'image/png', size: 1024, name: 'uav.png' })
    ).not.toThrow();

    expect(() => validateImageFile({ type: 'image/svg+xml', size: 1024, name: 'bad.svg' })).toThrow(
      FileValidationError
    );

    expect(() =>
      validateImageFile({ type: 'image/jpeg', size: 5 * 1024 * 1024, name: 'huge.jpg' })
    ).toThrow(FileValidationError);
  });

  it('validates assessment input fields and rejects invalid ranges', () => {
    const valid = validateAssessmentInput({
      zoneName: 'Adyar',
      wardNumber: 175,
      basin: 'Adyar Basin',
      imagerySource: 'UAV',
      rainfallMm24h: 120,
      waterDepthCm: 45,
      ndwiScore: 0.5,
      fieldObservation: 'Water pooling across Adyar main arterial intersection.',
    });
    expect(valid.zoneName).toBe('Adyar');

    expect(() =>
      validateAssessmentInput({
        zoneName: 'A',
        wardNumber: 175,
        basin: 'Adyar',
        imagerySource: 'UAV',
        rainfallMm24h: 100,
        waterDepthCm: 20,
        ndwiScore: 0.3,
        fieldObservation: 'Sufficiently long observation string.',
      })
    ).toThrow(ValidationError);

    expect(() =>
      validateAssessmentInput({
        zoneName: 'Adyar',
        wardNumber: 999,
        basin: 'Adyar',
        imagerySource: 'UAV',
        rainfallMm24h: 100,
        waterDepthCm: 20,
        ndwiScore: 0.3,
        fieldObservation: 'Sufficiently long observation string.',
      })
    ).toThrow(ValidationError);
  });
});
