# Mappy-Stars Frontend

This is a monorepo containing the landing page and the editor application.

## Structure

- `apps/landing`: Next.js application (Landing, Auth). Runs on port 4000.
- `apps/editor`: Vite + React application (Project Editor). Runs on port 4001.
- `packages/api`: Shared API client and types.
- `packages/ui`: Shared UI components (Shadcn).

## Development

To start both applications:

```bash
npm run start:dev
```

The landing page will be available at `http://localhost:4000`.
The editor will be available at `http://localhost:4000/projects` (via proxy) or directly at `http://localhost:4001/editor`.

## FSD (Feature-Sliced Design)

Both applications follow the FSD methodology.
Shared logic should be moved to `packages/` to avoid duplication.
