# Frontend UI

The UI source is laid out across `app`, `widgets`, `features`, `entities` and `shared`
directories. The heart of it is the **editor**, a three-pane workspace built around the editor
reducer (see `03-editor-state.md`).

> **Localization:** the UI is currently **English-only**. Legal copy lives in `src/widgets/legal/legal-content.ts`. There is no runtime locale switcher — see `13-i18n-theming.md`.

## Pages (App Router)

| Route                   | File                                    | Purpose                                                                              |
| ----------------------- | --------------------------------------- | ------------------------------------------------------------------------------------ |
| `/`                     | `src/app/page.tsx`                      | Marketing landing: hero, features, template examples carousel (`#examples`), contact |
| `/projects`             | `src/app/projects/(list)/page.tsx`      | Project list — create, **new from template**, rename, duplicate, delete, search/sort, sessionStorage cache |
| `/projects/[projectId]` | `src/app/projects/[projectId]/page.tsx` | Editor entry — resolves guest token / auth, loads the project, renders `EditorShell` |
| `/privacy`, `/terms`    | `src/app/{privacy,terms}/page.tsx`      | Legal pages from `widgets/legal/LegalDocumentPage` + `legal-content.ts`              |

`src/app/layout.tsx` sets `lang="en"`, root metadata, Umami analytics, `AuthProvider`, `Providers` (theme + tooltips + toasts), and `AuthModalProvider`.

Sign-in is a **global modal** (`widgets/auth-modal`), not a dedicated `/auth` page.

## The editor (`src/widgets/editor`)

`EditorShell` (`EditorShell.tsx`) is the orchestrator. It owns the editor reducer,
undo/redo history (`useEditorHistory`), selection, keyboard shortcuts (⌘Z / ⌘⇧Z / Delete / Esc),
autosave (`useEditorAutosave`), export (`useExportPoster`), and layout mode (`useEditorLayoutMode`).

**Desktop (`≥ xl` / 1280px)** — three overlay panes (`300px | flex | 320px`):

- **`ElementTreePanel`** (left) — project menu (rename, duplicate, delete), "add element" buttons, and
  the **layers list**. Reordering uses `@dnd-kit` (`SortableContext`, pointer + keyboard
  sensors) and dispatches `moveElementLayerOrder`. Rows support select (additive with ⌘),
  inline rename, visibility toggle, duplicate, delete, and type icons. Footer: `InspectorFooter` (credits/plan, save indicator).
- **`CanvasStage`** (center) — renders the poster: background (color + optional image),
  every visible element, selection highlights, alignment guides, marquee selection, and a
  **`CanvasZoomHud`** (fit, zoom slider, undo/redo, delete). Handles drag/move, free or aspect-locked resize (with type-specific resize math
  for star-maps, images, dividers), wheel zoom, pinch-to-zoom / two-finger pan on touch, and spacebar/right-drag pan. It renders a 3D
  tilt preview while a layer is being reordered.
- **`InspectorPanel`** (right) — context-sensitive controls split into floating `Card` sections
  (credits/export header, scrollable setting groups). Poster size (A0–A5 presets / custom cm),
  poster background fit & position, and per-element controls
  (star-map shape/date/colors/theme, text, image picker + crop, date, divider,
  coordinates), plus shared layout controls (x/y/w/h in cm, rotation, opacity, visibility).
  Opening the color picker holds autosave. Includes PNG/PDF export buttons (redirecting guests
  to sign in).

**Mobile (`< xl`)** — canvas-first layout (`EditorMobileLayout`):

- **`MobileEditorTopBar`** — back to projects, project menu, save indicator (`InspectorSaveIndicator`), credits cost, export.
- **Canvas** — full remaining height; pinch-to-zoom and two-finger pan; one-finger pan on empty
  viewport; larger resize touch targets; zoom HUD offset above the bottom nav (incl. safe-area).
- **Bottom nav** — Canvas | Layers | Add | Properties; tapping opens a **vaul** bottom sheet.
- **Properties** opens from the Properties tab, after picking a layer in Layers/Add, or after
  adding an element — not automatically on every canvas selection (so move/resize stay usable).
  Shows the same `InspectorPanel` body without the export header (export lives in the top bar),
  plus `InspectorFooter` (credits / buy / help) at the bottom of the sheet.
- **Side rail** is hidden on `/projects/[id]` to maximize canvas width.

`src/widgets/workspace` provides the surrounding shell: `ProjectsWorkspaceLayout` and
`AppSideRail` (icon nav with theme toggle, gallery toggle, account menu).

`src/widgets/page-projects` implements the projects grid (`ProjectCard`, search/sort toolbar, Plus upgrade dialog, **`TemplatesPickerDialog`**, admin **`ProjectTemplateDialog`**) with `projects-list-cache.ts` for instant re-paint. Template list data uses React Query (`queryKeys.projectTemplates` / `adminProjectTemplates`).

`src/widgets/page-home/sections/ResourcesSection.tsx` loads public templates for the landing-page examples carousel; clicking a card creates a project from that template (after auth when needed).

## Data-flow patterns

- **Edit**: canvas/inspector change → `dispatchWithHistory(updateElement|updateConfig)` →
  `isDirty` → debounced autosave → PUT → `syncProjectFromServer`.
- **Reorder**: dnd-kit drop → `moveElementLayerOrder` (recomputes `layerOrder`).
- **Live drag/resize**: no-history actions (`moveElements`/`resizeElement`) during the
  gesture; a single history snapshot is taken at gesture start; autosave is suppressed until
  the gesture ends.

## shadcn/ui

Vendored primitives live in `src/shared/ui/shadcn/` (button, card, dialog, dropdown-menu,
tabs, accordion, scroll-area, separator, select, slider, switch, checkbox, badge, alert,
tooltip, context-menu, …). Custom shared wrappers include `ColorInput` (with
`react-beautiful-color`), `CmBackedPosterPxInput`, `ThemeToggle`, `UserAvatar`. Toasts use `sonner`.
