import { ALLOWED_IMAGE_MIME_TYPES, MAX_UPLOAD_BYTES } from '../config/constants';
import { FileValidationError, ValidationError } from './errors';
import { UploadedAssessmentInput } from '../types';

const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
  '/': '&#x2F;',
};

/**
 * Escapes HTML special characters to prevent XSS in exported or serialized strings.
 */
export function escapeHtml(input: string): string {
  return input.replace(/[&<>"'/]/g, (char) => HTML_ESCAPE_MAP[char] ?? char);
}

/**
 * Strips non-printable control characters and trims untrusted text to a safe length.
 */
export function sanitizeText(value: string, maxLength = 500): string {
  let cleaned = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code >= 32 && code !== 127) {
      cleaned += value[i];
    }
  }
  return cleaned.trim().slice(0, maxLength);
}

/**
 * Neutralizes spreadsheet formula injection (CSV CWE-1236) and wraps cells safely.
 */
export function sanitizeCsvCell(value: string | number | boolean): string {
  const raw = String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  const escaped = formulaSafe.replace(/"/g, '""');
  return `"${escaped}"`;
}

/**
 * Validates an uploaded image file against MIME allowlist and maximum byte size.
 */
export function validateImageFile(file: { type: string; size: number; name: string }): void {
  const allowedSet = new Set<string>(ALLOWED_IMAGE_MIME_TYPES);
  if (!allowedSet.has(file.type)) {
    throw new FileValidationError(
      `Unsupported file format "${sanitizeText(file.name, 60)}". Upload PNG, JPEG, or WebP imagery.`
    );
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new FileValidationError(
      `Imagery file must be between 1 byte and ${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB.`
    );
  }
}

/**
 * Validates and normalizes user-submitted flood zone assessment form inputs.
 */
export function validateAssessmentInput(input: UploadedAssessmentInput): UploadedAssessmentInput {
  const zoneName = sanitizeText(input.zoneName, 80);
  const basin = sanitizeText(input.basin, 80);
  const imagerySource = sanitizeText(input.imagerySource, 80);
  const fieldObservation = sanitizeText(input.fieldObservation, 600);

  if (zoneName.length < 2) {
    throw new ValidationError('Zone name must be at least 2 characters.');
  }
  if (!Number.isInteger(input.wardNumber) || input.wardNumber < 1 || input.wardNumber > 200) {
    throw new ValidationError('Ward number must be an integer between 1 and 200.');
  }
  if (
    !Number.isFinite(input.rainfallMm24h) ||
    input.rainfallMm24h < 0 ||
    input.rainfallMm24h > 1000
  ) {
    throw new ValidationError('24-hour rainfall must be between 0 and 1000 mm.');
  }
  if (!Number.isFinite(input.waterDepthCm) || input.waterDepthCm < 0 || input.waterDepthCm > 600) {
    throw new ValidationError('Water depth must be between 0 and 600 cm.');
  }
  if (!Number.isFinite(input.ndwiScore) || input.ndwiScore < -1 || input.ndwiScore > 1) {
    throw new ValidationError('NDWI score must be between -1.0 and 1.0.');
  }
  if (fieldObservation.length < 10) {
    throw new ValidationError('Provide at least 10 characters of field observation.');
  }

  return {
    ...input,
    zoneName,
    basin: basin || 'Adyar Basin',
    imagerySource: imagerySource || 'UAV Survey Upload',
    fieldObservation,
  };
}
