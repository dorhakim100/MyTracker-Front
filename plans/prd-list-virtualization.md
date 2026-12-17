## Problem Statement

Long exercise and item lists get heavy as pages accumulate. Alternate and similar exercise lists feel slow by page 2–3 because every row stays mounted. Search and category browse grids have the same risk as results grow. We need virtualization that is reusable, keeps call sites minimal, and does not regress existing list behavior (drag, swipe, chat, non-opted-in lists).

## Solution

Add a shared virtualization layer on `@tanstack/react-virtual`: one core for estimate-and-measure sizing, list and grid layouts, and a parent-provided scroll element. Expose it as a thin hook and a thin CustomMui wrapper so future lists reuse the same logic. Opt `CustomList` into virtualization only where needed; always virtualize the shared item browse grid used by search results and category browse. Keep load-more on `BottomReachIndicator`. Leave MUI X chat message lists unchanged.

## User Stories

1. As a lifter changing an exercise, I want alternate suggestions to stay smooth after loading more pages, so I can browse without the sheet getting sluggish. (must-have)
2. As a lifter viewing exercise details, I want similar exercises to stay smooth after loading more pages, for the same reason. (must-have)
3. As a nutrition user browsing search or category results, I want the card grid to stay responsive as more items load, so scrolling does not degrade. (must-have)
4. As a developer adding a future long list or grid, I want a single reusable virtualization entry point (hook or wrapper), so I do not reimplement TanStack wiring. (must-have)
5. As a user of drag/swipe lists, chat, and other non-opted-in lists, I want existing behavior unchanged. (must-have)

## Implementation Decisions

- Library: `@tanstack/react-virtual` only (not React Query).
- One deep core; thin hook under hooks + thin CustomMui wrapper — both call the same core so behavior changes in one place.
- Consumers do not calculate item sizes; the module owns estimates and measurement.
- Scroll container is provided by the parent (ref / scroll element), not auto-detected by walking the DOM.
- `CustomList`: opt-in virtualization prop; if drag or swipe is enabled, skip virtualization and keep current behavior; keep enter animations when virtualized.
- v1 `CustomList` opt-in only for alternate and similar exercise lists; pass the parent sheet/scroll element.
- Extract a shared item browse grid for search results and category browse; always virtualize it; keep `BottomReachIndicator` for fetch; remove client-side visible-count slicing in search results.
- No new UI kit; reuse MUI / existing CustomMui patterns around the virtual layer.

## Testing Decisions

No automated tests unless explicitly requested later. Manual QA on alternate, similar, search results, category browse, and a drag/swipe `CustomList` to confirm no regression.

## Out of Scope

- Virtualizing MUI X chat (`ChatMessageList`) or replacing chat list rendering.
- Enabling virtualization on all `CustomList` call sites.
- Folding infinite-fetch / React Query into the virtualization module.
- Supporting drag or swipe together with virtualization in v1.
- Building a second list framework beyond the thin hook + wrapper over one core.

## Further Notes

- Pain today is render cost of mounted rows, not missing data caching.
- Chat remains on `@mui/x-chat`; prior chat plans assumed their list ownership — do not reopen that in this work.
- Prefer minimal consumer diffs: opt-in flag + scroll ref for lists; browse grid absorbs grid virtualization so search/category stay thin.
