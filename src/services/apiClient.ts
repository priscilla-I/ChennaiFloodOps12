import { FloodSeverity } from '../types';
import { ApiProxyError } from '../utils/errors';

export interface AssessDamageRequest {
  zoneId: string;
  zoneName: string;
  imagerySource: string;
  telemetrySummary: string;
  imageBase64?: string;
  imageMimeType?: string;
}

export interface AssessDamageResponse {
  zoneId: string;
  severity: FloodSeverity;
  confidence: number;
  reasoning: string;
  indicators: string[];
  model: string;
}

export interface HealthResponse {
  status: string;
  aiConfigured: boolean;
  timestamp: string;
}

/**
 * Queries server health and whether Gemini API integration is configured.
 */
export async function fetchApiHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch('/api/health', { signal });
  if (!response.ok) {
    throw new ApiProxyError('Failed to check backend health.', response.status);
  }
  return (await response.json()) as HealthResponse;
}

/**
 * Sends sanitized telemetry/imagery to the server-side Gemini proxy for damage classification.
 */
export async function requestDamageAssessment(
  payload: AssessDamageRequest,
  timeoutMs = 8000
): Promise<AssessDamageResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch('/api/assess-damage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      let errorMsg = `Assessment service returned HTTP ${response.status}.`;
      let errorCode = 'API_PROXY_ERROR';
      try {
        const errBody = (await response.json()) as { error?: string; code?: string };
        if (errBody.error) {
          errorMsg = errBody.error;
        }
        if (errBody.code) {
          errorCode = errBody.code;
        }
      } catch {
        // Ignore JSON parse errors on upstream failure payloads
      }
      throw new ApiProxyError(errorMsg, response.status, errorCode);
    }

    return (await response.json()) as AssessDamageResponse;
  } catch (error) {
    if (error instanceof ApiProxyError) {
      throw error;
    }
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new ApiProxyError('Assessment request timed out.', 504, 'TIMEOUT');
    }
    throw new ApiProxyError('Network error communicating with assessment server.', 503, 'NETWORK');
  } finally {
    clearTimeout(timer);
  }
}
