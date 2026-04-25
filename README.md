# Mappy-Stars Frontend

Single [Next.js](https://nextjs.org/) application: marketing home, authentication, project list, and the poster editor (App Router).

## Stack

- **Next.js** 16 (Turbopack in dev), **React** 19
- **Tailwind CSS** v4 (`@tailwindcss/postcss`), theme tokens in `src/app/globals.css` (`:root` / `.dark`, `@theme inline`)
- **[shadcn/ui](https://ui.shadcn.com/)** (**radix-mira** — компактный стиль для плотных UI, см. [Create → Mira](https://ui.shadcn.com/create?style=mira)): примитивы в `src/shared/ui/shadcn`, настройка CLI в `components.json`
- **Feature-Sliced Design** under `src/`

## Requirements

- Node.js 20+ (LTS recommended)
- npm

## Setup

```bash
cd frontend
npm install
cp .env.example .env
```

Edit `.env` if your API is not on the default URL.

## Environment

| Variable                 | Description |
| ------------------------ | ----------- |
| `NEXT_PUBLIC_API_URL`    | Backend base URL (no trailing `/api`). Default in code: `http://localhost:4002`. Used by the API client and by Next **rewrites** (see `next.config.ts`). |

Browser calls to `/api/*` are rewritten to `${NEXT_PUBLIC_API_URL}/api/*` during development and production.

## Scripts

| Command            | Description |
| ------------------ | ----------- |
| `npm run start:dev` | Dev server on **http://localhost:4000** |
| `npm run build`     | Production build |
| `npm run start`     | Serve production build |
| `npm run lint`      | ESLint |
| `npm run typecheck` | `tsc --noEmit` |

## Source layout (FSD)

| Folder        | Role |
| ------------- | ---- |
| `src/app`     | Next.js routes, layouts, global styles |
| `src/entities`| Domain models and state (e.g. project, user/auth) |
| `src/features`| User scenarios (e.g. save project) |
| `src/widgets` | Composite UI (e.g. editor shell) |
| `src/shared`  | UI kit, API client, i18n, utilities |

Import alias: `@/*` → `src/*` (see `tsconfig.json`).

### shadcn/ui CLI

Configuration lives in `components.json` (style: New York, UI path: `src/shared/ui/shadcn`). To add a component: `npx shadcn@latest add <name>` from the `frontend` directory.

Inside `shared/ui/shadcn`, ESLint (FSD) expects **relative** imports to `cn` — use `import { cn } from "../../lib/utils"`. If the CLI generates `@/shared/lib/utils`, switch it to that relative form.

## Production output

`next.config.ts` sets `output: "standalone"` for container-friendly deploys.
