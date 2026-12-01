# Security Policy — Chennai-FloodOps

## Threat Model

Chennai-FloodOps processes user-supplied ward telemetry, optional UAV/satellite imagery uploads, and AI-assisted flood severity classification via a Node.js/Express backend proxy.

| Asset / Entry Point          | Threat                                                   | Mitigation                                                                                                                                                               |
| ---------------------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `GEMINI_API_KEY`             | Exposure in client JavaScript bundles or error logs      | Kept strictly server-side in `process.env.GEMINI_API_KEY` inside `server.ts`. Never prefixed with `VITE_` and never returned in HTTP error bodies.                       |
| `POST /api/assess-damage`    | Abuse / DoS / API quota exhaustion                       | Per-IP sliding-window rate limiter (30 requests/minute returning HTTP 429 with `Retry-After`) + client-side 8 s `AbortController` timeout and TTL result cache.          |
| Image file uploads           | Oversized payloads or executable SVG/HTML uploads        | Client and server enforce MIME allowlist (`image/png`, `image/jpeg`, `image/webp`), regex base64 validation, and a strict 4 MB decoded size cap (`6mb` JSON body limit). |
| Telemetry & observation text | Cross-Site Scripting (XSS) & control-character injection | React safe text bindings (`dangerouslySetInnerHTML` avoided), `sanitizeText` control-character stripping, and `escapeHtml` before rendering Leaflet HTML popups.         |
| Situation report exports     | CSV Formula Injection (CWE-1236)                         | `sanitizeCsvCell` prefixes leading `=`, `+`, `-`, `@`, tab, or CR characters with `'` before quoting.                                                                    |
| Browser execution            | Clickjacking, MIME sniffing, unauthorized scripts        | `server.ts` sets `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy`.             |
| Dependencies                 | Supply-chain drift                                       | All runtime and dev dependencies in `package.json` are pinned to exact versions; `.env` is excluded via `.gitignore`.                                                    |

## Reporting a Vulnerability

If you discover a security issue, please avoid opening a public issue with exploit details. Contact the repository maintainer directly with reproduction steps and impact notes.
