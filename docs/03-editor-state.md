# Editor domain, state & autosave

A project is a poster (a sized canvas with a background) plus an ordered list of
**elements** (layers). The client edits this in a `useReducer` state machine and
periodically persists the whole document through an autosaving PUT.

Key files:

- Types: `src/entities/project/types.ts`, `src/shared/api/types.ts`
- Reducer & defaults: `src/entities/project/editor/{reducer,defaults}.ts`
- Server: `src/server/modules/editor/{editor-service,schemas,project-config,poster-background,poster-dimensions,starter-project-template}.ts`
- API: `src/app/api/projects/[projectId]/editor-state/route.ts`
- Autosave wiring: `src/widgets/editor/EditorShell.tsx`, `src/widgets/editor/hooks/{useEditorAutosave,useProjectSave}.ts`, `src/features/save-project/index.ts`, `src/shared/lib/editor-autosave.ts`

## The document model (`EditorProject`)

The API and client use a **nested** shape:

```ts
interface EditorProject {
  id: string;
  name: string;
  config: ProjectConfig;
  createdAt?: string;
  updatedAt?: string;
}

interface ProjectConfig {
  version: 1;
  width: number; // poster px (default A3 @ 300dpi: 3508)
  height: number; // poster px (default: 4961)
  background: PosterBackground;
  elements: EditorElement[];
}

interface PosterBackground {
  color: string; // canvas fill, e.g. "#0f172a"
  imageId: string | null; // user_images.$id; null = no image
  objectFit: "cover" | "contain" | "fill";
  objectPosition: string; // 9-point: "center", "top left", …
  imageVisible: boolean; // false keeps imageId but hides the image
}
```

`ProjectSummary` (project list) stays **flat**: `width`, `height`, `backgroundColor`, star-map
fields, `thumbContentSignature`, `lastSavedAt`, etc. are derived from `config` on the server. See
`docs/09-project-thumbnails.md` for thumbnail storage and generation. `lastSavedAt` is set on
editor autosave only; the projects list falls back to `updatedAt` when it is null.

> `config.background` is the **poster canvas** background. `element.config.backgroundColor` on
> a `star-map` is the star-map layer background — a separate field.

## The element model

Every element shares a base shape:

```ts
{
  (id, type, name, layerOrder, x, y, width, height, rotation, locked, visible, config); /* type-specific */
}
```

`x/y/width/height` are in poster pixels; `layerOrder` is the z-stack (0 = back). The seven
types and their `config`:

| Type           | `config` highlights                                                                                                                                                                                                                       |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `star-map`     | `date`, `time`, `lat`, `lon`, `timezone`, `lang`, `shape` (`circle`/`rect`), `width`, `starColor`, `backgroundColor`, `useSpectralColors`, a long set of `show*` layer toggles, `mapTheme` (per-layer style overrides), `frame` (`type` / color / opacity / strokeWidth / offset / pattern / `custom.builtinId` + `custom.params` — per-builtin knobs such as Star Wreath `starSize` 50–200%) |
| `date`         | `date`, `format` (`long`/`short`/`numeric`/`iso`/`day-month-{long,short,numeric,dotted}`), `color`, `fontFamily`, `fontSize`, `fontWeight`, plus optional `showDate`/`showTime`, `dateTimeSeparator`, `align`, `verticalAlign`, `letterSpacing`, `lineHeight`, `starMapSourceElementId` (link date/time to a star map) |
| `text`         | `text`, `color`, `fontFamily`, `fontSize`, `align`                                                                                                                                                                                        |
| `coordinates`  | `lat`, `lon`, `color`, `fontFamily`, `fontSize`, `align`, plus optional `format` (coordinate display), `showCoordinates`/`showLocation`, `locationDescription`/`locationSeparator`, `useStarMapLocationLabel`, `starMapSourceElementId`     |
| `divider`      | `color`, `type` (`solid`/`dashed`/…), `opacity` (0–100), `pattern`                                                                                                                                                                        |
| `canvas-frame` | `color`, `opacity`, `type` (`solid` / `dashed` / `dotted` / `double` / `nine-slice`), `pattern`, `strokeWidth`, `inset`, `borderRadius` (0–100% corner roundness, line types only), optional `nineSlice` (builtin or user SVG) — always pinned to fill the poster |
| `image`        | `userImageId`, `objectFit` (`cover`/`contain`/`fill`), `objectPosition` (9-point)                                                                                                                                                         |

## The editor reducer

State: `{ project, selectedElementIds[], isDirty, lastSavedAt }`. Notable actions:

- `load` / `syncProjectFromServer` / `restoreSnapshot` — replace document (after server
  load, after save, and for undo/redo respectively).
- `setSelection` — multi-select.
- `setBackgroundField` / `setCanvasSize` — change poster background or dimensions; canvas
  resize triggers **center-locked rescaling** of non-frame elements and keeps the
  `canvas-frame` flush to the new edges.
- `addElement` / `duplicateElement` (nudges +16px) / `removeElement(s)`.
- `updateElement` / `moveElement(s)` (drag/nudge, gesture-merged into one undo step) /
  `updateConfig` — all recorded. `resizeElement` is the only mutation with no history entry.
- `moveElementLayerOrder(activeIndex, overIndex)` — recomputes `layerOrder` (recorded).
- `markSaved` / `patchProjectMeta` (name change is recorded; server `updatedAt`/`createdAt` are not).

**`canvas-frame` is immutable in geometry**: position/size/rotation updates are ignored and
it's re-pinned to `(0, 0, config.width, config.height)`. On load, elements are normalized
(canvas-frame layout synced, divider/image configs coerced).

History (undo/redo) is managed in `EditorShell.tsx` via `useEditorHistory` as bidirectional
per-entry deltas (only changed elements/fields — see `history-patch.ts`), capped at 100 entries;
`updateElement` edits coalesce within ~450ms and move gestures merge into one step.

## Defaults for a new project

Blank `POST /api/projects` and guest create seed elements via `starter-project-template.ts`
(sensible placement relative to poster size; star-map/divider colors contrast the background).
For **curated** starters cloned from admin-published snapshots, see `17-project-templates.md`.

- Poster: `DEFAULT_NEW_PROJECT_POSTER_PX = mmToPosterPxPair(297, 420)` → **3508×4961 px**
  (ISO A3 portrait at 300 px/inch). `POSTER_PX_PER_CM = 300 / 2.54`. Min/max edge: 1 /
  100 000 px.
- New elements get sensible placement/sizing relative to poster size; star-map and divider
  colors are auto-derived to contrast the poster background.
- Poster-background defaults: no image, `cover`, `center`, visible.

## Editor-state API

`src/app/api/projects/[projectId]/editor-state/route.ts` (owner-authenticated):

- **GET** → returns the full `EditorProject` (`config.elements` sorted by `layerOrder`).
- **PUT** → accepts a partial document validated by `updateEditorStateSchema` (strict zod):

```ts
{ name?: string; config?: {
    width?: number;
    height?: number;
    background?: Partial<PosterBackground>;
    elements?: ProjectElementInput[];
}}
```

The server **normalizes** every element (`editor-service.ts`): clamps positions/sizes to
safe bounds, defaults `visible` to true, coerces per-type config, and re-pins the
canvas-frame. Persistence merges into `projects.config` with a single row update
(`mergeProjectConfig` + `serializeProjectConfig`).

A guest variant exists at `…/projects/guest/[projectId]/editor-state` (see
`06-projects-and-guests.md`).

## Autosave

Implemented in `useEditorAutosave` (`src/widgets/editor/hooks/useEditorAutosave.ts`) as a **two-phase debounce**:

1. **Quiet period** (`EDITOR_AUTOSAVE_QUIET_MS` = 500ms): no UI; resets on each edit.
2. **Persist countdown** (`getEditorAutosavePersistDelayMs()`, driven by `NEXT_PUBLIC_EDITOR_AUTOSAVE_DEBOUNCE_SECONDS`, default 2s): the "Saving…" indicator appears (`saveFooterPending`), then `flushSave` issues the PUT.

On success → `syncProjectFromServer` (clears `isDirty`, updates `lastSavedAt`). On failure → error toast with a retry, and autosave re-arms.

Autosave is **suppressed** while a canvas drag is in flight (live moves use no-history actions) and while the inspector color picker is open (live config edits). Resizing a circular star map debounces a server-side SVG raster refresh (~300ms) after the save.

`src/features/save-project/useSaveProject.ts` exposes `useSaveProject(guestToken?)` which targets the owned or guest editor-state endpoint accordingly. `EditorShell` wires it through `useProjectSave` for flush/retry coordination.
