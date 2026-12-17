# Plan: List virtualization

> Source PRD: [prd-list-virtualization.md](./prd-list-virtualization.md)

## Flow

For the developer. Read this section. Everything below is for the agent.

Long lists and item card grids only mount what’s on screen, via one shared TanStack Virtual core. Alternate/similar exercise lists opt in; search and category browse always use a shared virtualized grid. Drag/swipe lists, chat, and other `CustomList`s stay as they are.

1. Install the lib, ship the shared core + hook + CustomMui wrapper, teach `CustomList` opt-in virtualization, and turn it on for similar exercises (smooth after page 2–3).
2. Turn the same opt-in on for alternate exercises in change-exercise.
3. Extract a shared virtualized item browse grid; wire search results and category browse; keep bottom-reach load-more; drop client visible-count slicing.

- Parent scroll comes from the sheet/dialog (exposed context), not DOM walking.
- Consumers do not pass item sizes.
- Chat stays on MUI X `ChatMessageList`.

---

## Architectural decisions

- **Library**: `@tanstack/react-virtual` only. No React Query changes for this feature. No second UI kit.
- **Core ownership**: One deep virtualization core (estimate + measure, list vs grid/columns, overscan defaults). Thin `useVirtualList` in hooks and thin CustomMui wrapper both call that core only — never duplicate TanStack wiring.
- **Scroll element**: Real scroll parent is the SlideDialog content scroller (and ItemSearch sheet/results when applicable). Expose it via a small SlideDialog context (same pattern as title/tabs). Virtual consumers take optional `getScrollElement` / scroll ref; when omitted inside a sheet, use that context. No `parentElement` walks.
- **Sizing**: Module owns `estimateSize` defaults + `measureElement`. Call sites never calculate heights. Separate sensible defaults for standard list rows vs card/grid cells inside the module / wrappers.
- **CustomList**: Opt-in flag (e.g. `virtualized`). If `isDragable` or swipe is active, skip virtualization and keep today’s path. Keep `AnimatedWrapper` when virtualized. Loading / empty / skeleton paths unchanged.
- **Grid layout**: Prefer row-based virtualization for the 2-column browse grid (`ceil(count / columns)` rows), not a full 2D dual-virtualizer, unless measurement proves otherwise. Columns default to 2 to match today’s CSS.
- **Load-more**: Keep `BottomReachIndicator` outside the virtual window for fetch. Search results stop client `visibleCount` / `PAGE_SIZE` slicing; the virtualizer windows the DOM.
- **v1 CustomList enablement**: similar exercises + alternate exercises only.
- **Out of scope**: chat message list, broad CustomList enablement, drag+swipe+virtual together, folding fetch into the virtual core.
- **i18n / theme / tests**: no new user-facing copy expected; no automated tests unless requested later.
- **React standards**: no DOM query walks for scroll parents; refs/context only.

---

## Phase 1: Module + CustomList opt-in + similar exercises

**User stories**: 2, 4, 5 (partial)

### What to build

Install `@tanstack/react-virtual`.

Build the shared core used by:

- a thin hook under hooks (power / CustomList integration)
- a thin CustomMui wrapper (`items` + `renderItem`, optional columns, optional scroll getter)

Both must call the same core so future behavior changes live in one place.

Expose the SlideDialog content scroller through context so sheet children can virtualize without walking the DOM. Keep existing Sheet scroll behavior and overscroll-dismiss intact.

Extend `CustomList`:

- opt-in virtualization when the flag is set **and** drag/swipe are off
- otherwise identical to today’s render path (including drag, swipe, skeletons, empty, `onLoadMore` if still used elsewhere)
- when virtualized: only visible (+ overscan) rows mount; total size spacer keeps scroll height correct; measure after mount; keep enter animations as decided
- accept optional scroll element / use sheet scroller context when inside a dialog

Wire similar exercises (`ExerciseDetails` details similar list): set opt-in, ensure scroll element resolves to the details sheet scroller, keep `BottomReachIndicator` + `fetchNextPage` as today. Loading and empty states unchanged.

### Acceptance criteria

- [ ] Package installed; core has a single implementation shared by hook and CustomMui wrapper
- [ ] SlideDialog scroller is available to children without DOM parent walks
- [ ] Similar exercises with multiple loaded pages only mounts a viewport’s worth of rows; scroll and load-more still work
- [ ] Non-virtualized `CustomList` (including a drag or swipe list) behaves as before
- [ ] Similar list consumers do not pass item pixel sizes

---

## Phase 2: Alternate exercises opt-in

**User stories**: 1, 5

### What to build

Apply the same `CustomList` opt-in + sheet scroll context pattern to alternate exercises in `ChangeExercise`. Keep filters, swap actions, skeletons, `NoResults`, and `BottomReachIndicator` / `fetchNextPage` behavior. No new virtualization API surface beyond what Phase 1 shipped.

### Acceptance criteria

- [ ] Alternate list stays smooth after loading page 2–3
- [ ] Change-exercise interactions (open details, swap, filter, load more) unchanged
- [ ] Drag/swipe lists elsewhere still unaffected

---

## Phase 3: Shared virtualized browse grid

**User stories**: 3, 4

### What to build

Extract a shared item browse grid used by search results and category browse (same 2-column `ItemCard` layout and sentinel pattern). Grid always virtualizes through the shared core / CustomMui wrapper (or a thin browse-specific face over that wrapper — no second TanStack integration).

`SearchResults`:

- render full loaded `allItems` through the virtual grid (remove `visibleCount` / `PAGE_SIZE` client windowing)
- keep merge of search hits + category extras
- keep `BottomReachIndicator` for extending local window via fetch when `hasNextPage`
- loading skeletons and empty state unchanged

`CategoryBrowse`:

- same shared grid + sentinel
- keep error / empty / skeleton paths

Pass / resolve scroll element from ItemSearch sheet (or results scroller) the same way as Phase 1 — prefer context or an existing root ref already on the search shell; no DOM walks.

Visual parity: 2 columns, gaps, card behavior, favorites, click handlers.

### Acceptance criteria

- [ ] Search results and category browse share one grid implementation
- [ ] Long result sets only mount visible (+ overscan) cards
- [ ] Infinite load via `BottomReachIndicator` still works; search no longer uses client `visibleCount` slicing
- [ ] Empty, loading, and error states still look and behave as today
- [ ] No regression to text-search `CustomList` modes that were not opted in

---

## Manual QA (all phases)

- Similar + alternate: load several pages, scroll, open item, swap/filter where applicable; light/dark
- Search results grid + category browse: scroll, favorite, open details, load more
- Spot-check a drag-reorder `CustomList` and exercise/session chat — unchanged
