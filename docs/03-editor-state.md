# Editor domain, state & autosave

A project is a poster (a sized canvas with a background) plus an ordered list of
**elements** (layers). The client edits this in a `useReducer` state machine and
periodically persists the whole document through an autosaving PUT.

Key files:
- Types: `src/entities/project/types.ts`, `src/shared/api/types.ts`
- Reducer & defaults: `src/entities/project/editor/{reducer,defaults}.ts`
- Server: `src/server/modules/editor/{editor-service,schemas,types,poster-background,poster-dimensions}.ts`
- API: `src/app/api/projects/[projectId]/editor-state/route.ts`
- Autosave wiring: `src/widgets/editor/editor-shell.tsx`, `src/features/save-project/index.ts`

## The element model

Every element shares a base shape:

```ts
{ id, type, name, layerOrder, x, y, width, height, rotation,
  locked, visible, config /* type-specific */ }
```

`x/y/width/height` are in poster pixels; `layerOrder` is the z-stack (0 = back). The seven
types and their `config`:

| Type | `config` highlights |
| --- | --- |
| `star-map` | `date`, `time`, `lat`, `lon`, `timezone`, `lang`, `shape` (`circle`/`rect`), `width`, `starColor`, `backgroundColor`, `useSpectralColors`, a long set of `show*` layer toggles, `mapRingFrames[]`, `mapTheme` (per-layer style overrides) |
| `date` | `date`, `format` (`long`/`short`/`numeric`), `color`, `fontFamily`, `fontSize`, `fontWeight` |
| `text` | `text`, `color`, `fontFamily`, `fontSize`, `align` |
| `coordinates` | `lat`, `lon`, `color`, `fontFamily`, `fontSize`, `align` |
| `divider` | `color`, `lineStyle` (`solid`/`dashed`), `opacity` (0–100) |
| `canvas-frame` | `color`, `strokeWidth`, `inset`, `borderRadius` — always pinned to fill the poster |
| `image` | `userImageId`, `objectFit` (`cover`/`contain`/`fill`), `objectPosition` (9-point) |

The document (`EditorProject`) also carries poster fields: `posterWidth`, `posterHeight`,
`backgroundColor`, and the poster-background image fields
(`posterBackgroundUserImageId`, `…ObjectFit`, `…ObjectPosition`, `…ImageVisible`).

## The editor reducer

State: `{ project, selectedElementIds[], isDirty, lastSavedAt }`. Notable actions:

- `load` / `syncProjectFromServer` / `restoreSnapshot` — replace document (after server
  load, after save, and for undo/redo respectively).
- `setSelection` — multi-select.
- `setProjectField` / `setPosterCanvasSize` — change poster props; both trigger
  **center-locked rescaling** of non-frame elements when the poster resizes, and keep the
  `canvas-frame` flush to the new edges.
- `addElement` / `duplicateElement` (nudges +16px) / `removeElement(s)`.
- `updateElement` (with history) / `resizeElement` & `moveElement(s)` (live drag, no history
  snapshot) / `updateConfig`.
- `moveElementLayerOrder(activeIndex, overIndex)` — recomputes `layerOrder`.
- `markSaved` / `patchProjectMeta`.

**`canvas-frame` is immutable in geometry**: position/size/rotation updates are ignored and
it's re-pinned to `(0, 0, posterWidth, posterHeight)`. On load, elements are normalized
(canvas-frame layout synced, divider/image configs coerced).

History (undo/redo) is managed in `editor-shell.tsx` via past/future snapshot refs;
`updateElement` edits coalesce within ~450ms.

## Defaults for a new project

- Poster: `DEFAULT_NEW_PROJECT_POSTER_PX = mmToPosterPxPair(297, 420)` → **3508×4961 px**
  (ISO A3 portrait at 300 px/inch). `POSTER_PX_PER_CM = 300 / 2.54`. Min/max edge: 1 /
  100 000 px.
- New elements get sensible placement/sizing relative to poster size; star-map and divider
  colors are auto-derived to contrast the poster background.
- Poster-background defaults: no image, `cover`, `center`, visible.

## Editor-state API

`src/app/api/projects/[projectId]/editor-state/route.ts` (owner-authenticated):

- **GET** → returns the full `EditorProject` (elements sorted by `layerOrder`).
- **PUT** → accepts a partial document validated by `updateEditorStateSchema` (strict zod):
  poster fields plus an optional `elements[]`, each matching `projectElementInputSchema`
  (`type` enum, numeric geometry, optional `config` record). `backgroundColor` is hex;
  `posterBackground*` fields are enum/UUID-validated.

The server **normalizes** every element (`editor-service.ts`): clamps positions/sizes to
safe bounds, defaults `visible` to true, coerces per-type config, and re-pins the
canvas-frame. Persistence replaces the project's element set atomically (delete + insert
into `project_elements`).

A guest variant exists at `…/projects/guest/[projectId]/editor-state` (see
`06-projects-and-guests.md`).

## Autosave

Implemented in `editor-shell.tsx` as a **two-phase debounce**:

1. **Quiet period** (`NEXT_PUBLIC_EDITOR_AUTOSAVE_DEBOUNCE`-adjacent ~500ms): no UI; resets
   on each edit.
2. **Persist countdown** (`NEXT_PUBLIC_EDITOR_AUTOSAVE_DEBOUNCE_SECONDS`, default 2s): the
   "Saving…" footer appears, then `flushSave` issues the PUT.

On success → `syncProjectFromServer` (clears `isDirty`, updates `lastSavedAt`). On failure
→ error toast with a retry, and autosave re-arms.

Autosave is **suppressed** while a canvas drag is in flight (live moves use no-history
actions) and while the inspector color picker is open (live config edits). Resizing a
circular star map debounces a server-side SVG raster refresh (~300ms) after the save.

`src/features/save-project/index.ts` exposes `useSaveProject(guestToken?)` which targets the
owned or guest editor-state endpoint accordingly.
