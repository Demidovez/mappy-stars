# Frontend UI

The UI source is laid out across `app`, `widgets`, `features`, `entities` and `shared`
directories. The heart of it is the **editor**, a three-pane workspace built around the editor
reducer (see `03-editor-state.md`).

## Pages (App Router)

| Route                   | File                                    | Purpose                                                                              |
| ----------------------- | --------------------------------------- | ------------------------------------------------------------------------------------ |
| `/`                     | `src/app/page.tsx`                      | Marketing landing: hero, feature showcase, steps, examples gallery, contact form     |
| `/projects`             | `src/app/projects/page.tsx`             | Project list — create, rename, duplicate, delete                                     |
| `/projects/[projectId]` | `src/app/projects/[projectId]/page.tsx` | Editor entry — resolves guest token / auth, loads the project, renders `EditorShell` |
| `/privacy`, `/terms`    | `src/app/{privacy,terms}/page.tsx`      | Legal pages rendered from i18n dictionaries                                          |

`src/app/layout.tsx` sets the Inter font (latin + cyrillic), metadata, and the provider
stack (theme → tooltip → locale → toaster), `AuthProvider`, and `AuthModalProvider`.

## The editor (`src/widgets/editor`)

`EditorShell` (`editor-shell.tsx`) is the orchestrator. It owns the editor reducer,
undo/redo history (past/future snapshot refs), selection, keyboard shortcuts (⌘Z / ⌘⇧Z /
Delete / Esc), and the autosave lifecycle.

**Desktop (`≥ xl` / 1280px)** — three overlay panes (`300px | flex | 320px`):

- **`ElementTreePanel`** (left) — project menu (rename, duplicate, delete), "add element" buttons, and
  the **layers list**. Reordering uses `@dnd-kit` (`SortableContext`, pointer + keyboard
  sensors) and dispatches `moveElementLayerOrder`. Rows support select (additive with ⌘),
  inline rename, visibility toggle, duplicate, delete, and type icons.
- **`CanvasStage`** (center) — renders the poster: background (color + optional image),
  every visible element, selection highlights, alignment guides, marquee selection, and a
  zoom HUD. Handles drag/move, free or aspect-locked resize (with type-specific resize math
  for star-maps, images, dividers), wheel zoom, and spacebar/right-drag pan. It renders a 3D
  tilt preview while a layer is being reordered.
- **`InspectorPanel`** (right) — context-sensitive controls split into floating `Card` sections
  (credits/export header, scrollable setting groups). Poster size (A0–A5 presets / custom cm),
  poster background fit & position, and per-element controls
  (star-map shape/date/colors/theme/ring frames, text, image picker + crop, date, divider,
  coordinates), plus shared layout controls (x/y/w/h in cm, rotation, opacity, visibility).
  Opening the color picker holds autosave. Includes PNG/PDF export buttons (redirecting guests
  to sign in).
- **`InspectorChangelogFooter`** — the "Saving…" status, the plan badge, and support links
  (in the left panel footer on desktop).

**Mobile (`< xl`)** — canvas-first layout (`EditorMobileLayout`):

- **Top bar** — back to projects, project menu, save indicator, credits, export.
- **Canvas** — full remaining height; pinch-to-zoom and two-finger pan; one-finger pan on empty
  viewport; larger resize touch targets; zoom HUD offset above the bottom nav.
- **Bottom nav** — Canvas | Layers | Add | Properties; tapping opens a **vaul** bottom sheet.
- **Properties sheet** auto-opens when a layer is selected; shows the same `InspectorPanel`
  body without the export header (export lives in the top bar).
- **Side rail** is hidden on `/projects/[id]` to maximize canvas width.

`src/widgets/workspace` provides the surrounding shell: `ProjectsWorkspaceLayout` and
`AppSideRail` (icon nav with theme toggle, locale switcher, gallery toggle, account menu).

## Changelog dialog

`InspectorChangelogFooter` fetches `GET /api/health/changelog` (shape: `{ releases: [{
version, fixes: {en,ru}, improvements: {en,ru} }] }`). It auto-opens when the latest version
differs from the last-seen version stored in `localStorage`, supports newer/older paging, and
renders the localized lines for the current locale.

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
`react-beautiful-color`), `CmBackedPosterPxInput`, `LocaleSwitcher`, `ThemeToggle`,
`UserAccountMenu`. Toasts use `sonner`.
