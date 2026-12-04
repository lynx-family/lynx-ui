---
"@lynx-js/lynx-ui-sheet": minor
---

Add `SheetNestedScrollContent` with a coordinated native scroll gesture exposed via both a render prop and the argument-free `useSheetScrollGesture` Hook, supporting four-sided natural handoff (`start` for `bottom` / `right`, `end` for `top` / `left`), closing flings, mid-snap reversal settlement, and imperative close/snap guards.

Add `SheetFooter` pinned on the main thread during snapping and dismissal, bounded `'fit'` snap points (`{ fit: { min?, max? } }`), finger-anchored rubber-band drag state (`sheetDrag`), `surfaceViewProps` / `innerViewProps` / `innerClassName` / `innerStyle` on `SheetContent` and `SheetNestedScrollContent`, and `user-interaction-enabled` gating on `SheetBackdrop`.
