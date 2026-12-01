import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3000);
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const VALID_SEVERITIES = new Set(['None', 'Minor', 'Major', 'Destroyed']);

interface RateWindow {
  timestamps: number[];
}

const rateLimitStore = new Map<string, RateWindow>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 30;

/**
 * Cleans up and checks sliding-window rate limits per client IP.
 */
function checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const entry = rateLimitStore.get(clientKey) ?? { timestamps: [] };
  const active = entry.timestamps.filter((t) => t > windowStart);

  if (active.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = active[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    rateLimitStore.set(clientKey, { timestamps: active });
    return { allowed: false, retryAfterSec };
  }

  active.push(now);
  rateLimitStore.set(clientKey, { timestamps: active });
  return { allowed: true, retryAfterSec: 0 };
}

/**
 * Strips control characters and truncates untrusted text inputs safely.
 */
function sanitizePlainText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') {
    return '';
  }
  let cleaned = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code >= 32 && code !== 127) {
      cleaned += value[i];
    }
  }
  return cleaned.trim().slice(0, maxLen);
}

/**
 * Validates optional base64 imagery payload against allowed MIME types and size limits.
 */
function validateImagePayload(
  imageBase64: unknown,
  imageMimeType: unknown
): { ok: true; base64?: string; mimeType?: string } | { ok: false; message: string } {
  if (imageBase64 === undefined || imageBase64 === null || imageBase64 === '') {
    return { ok: true };
  }
  if (typeof imageBase64 !== 'string' || typeof imageMimeType !== 'string') {
    return { ok: false, message: 'Invalid image payload format.' };
  }
  if (!ALLOWED_MIME_TYPES.has(imageMimeType)) {
    return { ok: false, message: 'Unsupported image type. Use PNG, JPEG, or WebP.' };
  }
  const stripped = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
  if (!/^[A-Za-z0-9+/=]+$/.test(stripped)) {
    return { ok: false, message: 'Malformed base64 image data.' };
  }
  const decodedBytes = Buffer.byteLength(stripped, 'base64');
  if (decodedBytes <= 0 || decodedBytes > MAX_IMAGE_BYTES) {
    return { ok: false, message: 'Image exceeds the 4 MB upload size limit.' };
  }
  return { ok: true, base64: stripped, mimeType: imageMimeType };
}

/**
 * Applies defensive security headers including Content-Security-Policy.
 */
function securityHeadersMiddleware(_req: Request, res: Response, next: NextFunction): void {
  const scriptSrc = IS_PRODUCTION ? "'self'" : "'self' 'unsafe-inline'";
  const csp = [
    "default-src 'self'",
    `script-src ${scriptSrc}`,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com data:",
    "img-src 'self' data: blob: https://*.tile.openstreetmap.org",
    "connect-src 'self' ws: wss: https://*.tile.openstreetmap.org",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');

  res.setHeader('Content-Security-Policy', csp);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
}

/**
 * Applies per-IP rate limiting to backend API endpoints.
 */
function apiRateLimitMiddleware(req: Request, res: Response, next: NextFunction): void {
  const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
  const result = checkRateLimit(clientIp);
  if (!result.allowed) {
    res.setHeader('Retry-After', String(result.retryAfterSec));
    res.status(429).json({
      error: 'Too many assessment requests. Please wait before retrying.',
      code: 'RATE_LIMITED',
    });
    return;
  }
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.disable('x-powered-by');
  app.use(securityHeadersMiddleware);
  app.use(express.json({ limit: '6mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY),
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/assess-damage', apiRateLimitMiddleware, async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Request body must be a JSON object.', code: 'INVALID_BODY' });
      return;
    }

    const zoneId = sanitizePlainText(body.zoneId, 64);
    const zoneName = sanitizePlainText(body.zoneName, 120);
    const imagerySource = sanitizePlainText(body.imagerySource, 80);
    const telemetrySummary = sanitizePlainText(body.telemetrySummary, 1000);

    if (!zoneId || !zoneName || !telemetrySummary) {
      res.status(400).json({
        error: 'zoneId, zoneName, and telemetrySummary are required.',
        code: 'MISSING_FIELDS',
      });
      return;
    }

    const imageValidation = validateImagePayload(body.imageBase64, body.imageMimeType);
    if (!imageValidation.ok) {
      res.status(400).json({ error: imageValidation.message, code: 'INVALID_IMAGE' });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(503).json({
        error: 'Gemini assessment service is not configured on the server.',
        code: 'AI_UNAVAILABLE',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const promptText = [
        `Assess flood disaster severity for Chennai zone "${zoneName}" (${zoneId}).`,
        `Imagery source: ${imagerySource || 'Sentinel-2 + UAV'}.`,
        `Telemetry & field report: ${telemetrySummary}`,
        'Classify flood severity strictly as one of: None, Minor, Major, Destroyed.',
        'Provide a confidence score between 0 and 1, concise reasoning (<= 28 words), and 2-3 observed indicators.',
      ].join('\n');

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [
        { text: promptText },
      ];

      if (imageValidation.base64 && imageValidation.mimeType) {
        parts.unshift({
          inlineData: {
            mimeType: imageValidation.mimeType,
            data: imageValidation.base64,
          },
        });
      }

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts },
        config: {
          systemInstruction:
            'You are a remote-sensing flood damage analyst for Greater Chennai disaster operations. Return calibrated, factual flood classifications without fabricating field details.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              severity: {
                type: Type.STRING,
                description: 'Flood severity classification: None, Minor, Major, or Destroyed.',
              },
              confidence: {
                type: Type.NUMBER,
                description: 'Confidence score from 0.0 to 1.0.',
              },
              reasoning: {
                type: Type.STRING,
                description: 'Brief evidence summary supporting the classification.',
              },
              indicators: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Key hydrological or structural indicators.',
              },
            },
            required: ['severity', 'confidence', 'reasoning', 'indicators'],
          },
        },
      });

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          error: 'Empty response received from assessment model.',
          code: 'UPSTREAM_EMPTY',
        });
        return;
      }

      const parsed = JSON.parse(rawText) as {
        severity?: unknown;
        confidence?: unknown;
        reasoning?: unknown;
        indicators?: unknown;
      };

      const severity =
        typeof parsed.severity === 'string' && VALID_SEVERITIES.has(parsed.severity)
          ? parsed.severity
          : 'Major';
      const confidence =
        typeof parsed.confidence === 'number' && Number.isFinite(parsed.confidence)
          ? Math.min(1, Math.max(0, parsed.confidence))
          : 0.75;
      const reasoning = sanitizePlainText(parsed.reasoning, 280) || 'Assessed from telemetry.';
      const indicators = Array.isArray(parsed.indicators)
        ? parsed.indicators
            .slice(0, 4)
            .map((item) => sanitizePlainText(item, 80))
            .filter(Boolean)
        : [];

      res.json({
        zoneId,
        severity,
        confidence,
        reasoning,
        indicators,
        model: 'gemini-4-hydrogen',
      });
    } catch (err) {
      console.error('[FloodOps] Upstream Gemini assessment error:', (err as Error).message);
      res.status(502).json({
        error: 'Assessment model request failed.',
        code: 'UPSTREAM_ERROR',
      });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.info(`[FloodOps] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error: unknown) => {
  console.error('[FloodOps] Failed to start server:', error);
  process.exit(1);
});
