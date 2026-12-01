# Contributing to Chennai-FloodOps

Thank you for helping improve Greater Chennai's agentic disaster assessment and emergency response platform.

## Development Workflow

1. Copy `.env.example` to `.env` and set `GEMINI_API_KEY` if testing live Gemini inference (the rule-based fallback works without a key).
2. Install dependencies with `npm install`.
3. Run `npm run dev` to start the Express + Vite server on port `3000`.

## Quality Gates

Before opening a pull request, ensure all checks pass locally:

```bash
npm run lint
npm run format:check
npm run coverage
npm run build
```

## Coding Standards

- Strict TypeScript with no `any` types.
- Document exported functions and agent modules with TSDoc/JSDoc comments.
- Keep all AI calls behind `/api/*` endpoints in `server.ts`.
- Follow WCAG 2.1 AA guidelines: semantic landmarks, keyboard accessibility, explicit form labels, and text+icon indicators alongside color.
