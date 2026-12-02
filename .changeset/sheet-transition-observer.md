---
"@lynx-js/lynx-ui-sheet": minor
"@lynx-example/lynx-ui-sheet": patch
---

Add opt-in `useSheetSurface({ frame, cornerRadius })` and `SheetSurfaceHandle` (`surface` prop on `SheetContent` and `SheetNestedScrollContent`) for floating constraint frames (`insets`, `width`, `maxWidth`, `align`), exposed corner radii with unified replace semantics, hardware dual-translate surface clipping, and synchronous main-thread `SheetSurfaceController` updates (`setFrame`, `setCornerRadius`, `getViewportSize`) with zero bundle cost when unused.

Expose main-thread transition callbacks on `SheetRoot` (`main-thread:onSnapStart`, `main-thread:onDragStart`, `main-thread:onPositionChange`, and `main-thread:onPresenceChange`), and add `Attached`, `Floating`, `FloatingFit`, `SurfaceRef`, and `Transition` examples.
