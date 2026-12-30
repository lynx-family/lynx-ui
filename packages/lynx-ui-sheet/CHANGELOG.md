# @lynx-js/lynx-ui-sheet

## 3.146.1

### Patch Changes

- Fix a memory leak that kept detached Sheet elements alive after repeated open and close cycles. ([#437](https://github.com/lynx-family/lynx-ui/pull/437))

## 3.146.0

### Patch Changes

- Upgrade `@lynx-js/motion` to 0.0.10 so Motion listeners can subscribe when their values initialize late. ([#431](https://github.com/lynx-family/lynx-ui/pull/431))

## 3.144.0

### Minor Changes

- Add self-contained `SheetBody` with four-sided hardware-clipped `viewportInsets` (including RTL `start` and `end`), `bodyViewProps`, kebab-case inline fit bounds, multi-body subscription, and a constant view hierarchy that never remounts children across inset or snap changes. ([#400](https://github.com/lynx-family/lynx-ui/pull/400))

- Add `SheetNestedScrollContent` with a coordinated native scroll gesture exposed via both a render prop and the argument-free `useSheetScrollGesture` Hook, supporting four-sided natural handoff (`start` for `bottom` / `right`, `end` for `top` / `left`), closing flings, mid-snap reversal settlement, and imperative close/snap guards. ([#387](https://github.com/lynx-family/lynx-ui/pull/387))
  
  Add `SheetFooter` pinned on the main thread during snapping and dismissal, bounded `'fit'` snap points (`{ fit: { min?, max? } }`), finger-anchored rubber-band drag state (`sheetDrag`), `surfaceViewProps` / `innerViewProps` / `innerClassName` / `innerStyle` on `SheetContent` and `SheetNestedScrollContent`, and `user-interaction-enabled` gating on `SheetBackdrop`.
- Add optional `SheetPositioner` for local viewports with `insets`, optional `width` and `height`, automatic host measurement, `onSizeChange`, and sibling `SheetBackdrop` hit-testing. ([#397](https://github.com/lynx-family/lynx-ui/pull/397))

- Add opt-in `useSheetSurface({ frame, cornerRadius })` and `SheetSurfaceHandle` (`surface` prop on `SheetContent` and `SheetNestedScrollContent`) for floating constraint frames (`insets`, `width`, `maxWidth`, `align`), exposed corner radii with unified replace semantics, hardware dual-translate surface clipping, and synchronous main-thread `SheetSurfaceController` updates (`setFrame`, `setCornerRadius`, `getViewportSize`) with zero bundle cost when unused. ([#388](https://github.com/lynx-family/lynx-ui/pull/388))
  
  Expose main-thread transition callbacks on `SheetRoot` (`main-thread:onSnapStart`, `main-thread:onDragStart`, `main-thread:onPositionChange`, and `main-thread:onPresenceChange`), and add `Attached`, `Floating`, `FloatingFit`, `SurfaceRef`, and `Transition` examples.

### Patch Changes

- Updated dependencies [[`eabcea1`](https://github.com/lynx-family/lynx-ui/commit/eabcea171a9436a469a66338e3f2f09b4fdea429)]:
  - @lynx-js/lynx-ui-common@3.144.0
  - @lynx-js/lynx-ui-dialog@3.144.0
  - @lynx-js/lynx-ui-overlay@3.144.0
  - @lynx-js/lynx-ui-presence@3.144.0

## 3.143.0

### Patch Changes

- Include missing README/CHANGELOG/SKILL/LICENSE files in published tarballs and exclude test and workspace-only config files. ([#404](https://github.com/lynx-family/lynx-ui/pull/404))
- Updated dependencies [[`29beec7`](https://github.com/lynx-family/lynx-ui/commit/29beec7b241026010b83c417f7e1d1c961cd4f09)]:
  - @lynx-js/lynx-ui-common@3.143.0
  - @lynx-js/lynx-ui-dialog@3.143.0
  - @lynx-js/lynx-ui-overlay@3.143.0
  - @lynx-js/lynx-ui-presence@3.143.0

## 3.142.0

### Patch Changes

- Accept React 18 and newer types. ReactLynx still defines the compatible versions for each app. ([#383](https://github.com/lynx-family/lynx-ui/pull/383))

- Upgrade @lynx-js/motion to 0.0.8. ([#381](https://github.com/lynx-family/lynx-ui/pull/381))

- Updated dependencies [[`9bc4636`](https://github.com/lynx-family/lynx-ui/commit/9bc4636f0ce3b3b01a0f577d776c4a52a9926e83), [`49cb3c5`](https://github.com/lynx-family/lynx-ui/commit/49cb3c5b20d9346ff0f8b314367b4c8e354d195d)]:
  - @lynx-js/lynx-ui-presence@3.142.0
  - @lynx-js/lynx-ui-common@3.142.0
  - @lynx-js/lynx-ui-dialog@3.142.0
  - @lynx-js/lynx-ui-overlay@3.142.0

## 3.140.1

### Patch Changes

- Allow an opening fling to restore the sheet from the dismiss zone instead of closing it. ([#363](https://github.com/lynx-family/lynx-ui/pull/363))

- Updated dependencies [[`20f5316`](https://github.com/lynx-family/lynx-ui/commit/20f531645f7c0e6766269d15129de93f53d9c8ea)]:
  - @lynx-js/lynx-ui-presence@3.140.1
  - @lynx-js/lynx-ui-dialog@3.140.1

## 3.139.0

### Patch Changes

- Correct generated API types for scroll callbacks and union-valued arrays. ([#273](https://github.com/lynx-family/lynx-ui/pull/273))

- Updated dependencies [[`1a4ad19`](https://github.com/lynx-family/lynx-ui/commit/1a4ad190993d57425b4c377a7dd63882cc65a8d2), [`7be1704`](https://github.com/lynx-family/lynx-ui/commit/7be170409acf1720185c1108430fb26da7e613d5)]:
  - @lynx-js/lynx-ui-common@3.139.0
  - @lynx-js/lynx-ui-presence@3.139.0
  - @lynx-js/lynx-ui-dialog@3.139.0
  - @lynx-js/lynx-ui-overlay@3.139.0

## 3.137.0

### Patch Changes

- Emit declaration imports with explicit ESM-compatible paths. ([#280](https://github.com/lynx-family/lynx-ui/pull/280))

- Updated dependencies [[`064ea4e`](https://github.com/lynx-family/lynx-ui/commit/064ea4e49cd3d0ac5754519cbee43d8ab3040024)]:
  - @lynx-js/lynx-ui-common@3.137.0
  - @lynx-js/lynx-ui-dialog@3.137.0
  - @lynx-js/lynx-ui-overlay@3.137.0
  - @lynx-js/lynx-ui-presence@3.137.0

## 3.136.0

### Patch Changes

- Exclude test modules from compiled package output. ([#255](https://github.com/lynx-family/lynx-ui/pull/255))

- Updated dependencies [[`0257f8b`](https://github.com/lynx-family/lynx-ui/commit/0257f8bc9fbe6b8a51df00663c7860827ce468b2)]:
  - @lynx-js/lynx-ui-common@3.136.0
  - @lynx-js/lynx-ui-dialog@3.136.0
  - @lynx-js/lynx-ui-overlay@3.136.0
  - @lynx-js/lynx-ui-presence@3.136.0

## 3.135.4

### Patch Changes

- Upgrade the Lynx and Rsbuild toolchain dependencies used to build lynx-ui packages. ([#233](https://github.com/lynx-family/lynx-ui/pull/233))

- Updated dependencies [[`753556b`](https://github.com/lynx-family/lynx-ui/commit/753556bc1acb77e05567aba3b8b5ab057b9f670b), [`753556b`](https://github.com/lynx-family/lynx-ui/commit/753556bc1acb77e05567aba3b8b5ab057b9f670b)]:
  - @lynx-js/lynx-ui-common@3.135.4
  - @lynx-js/lynx-ui-dialog@3.135.4
  - @lynx-js/lynx-ui-overlay@3.135.4
  - @lynx-js/lynx-ui-presence@3.135.4

## 3.135.3

### Patch Changes

- Updated dependencies [[`44c1de6`](https://github.com/lynx-family/lynx-ui/commit/44c1de68cf47e03c5136431a9efea7cbee69e752)]:
  - @lynx-js/lynx-ui-common@3.135.3
  - @lynx-js/lynx-ui-dialog@3.135.3
  - @lynx-js/lynx-ui-overlay@3.135.3
  - @lynx-js/lynx-ui-presence@3.135.3

## 3.134.0

### Patch Changes

- Updated dependencies [[`92ae41f`](https://github.com/lynx-family/lynx-ui/commit/92ae41f375edc015087c352211a82f582ac1d010)]:
  - @lynx-js/lynx-ui-dialog@3.134.0
  - @lynx-js/lynx-ui-presence@3.134.0

## 3.133.1

### Patch Changes

- Fix side drawer positioning with oversized SheetContent surfaces, make `enableRTL` set the Sheet viewport direction, fix mixed `fit` snap point sizing on the main thread, and fix `SheetHandle` drag touch handling. ([#196](https://github.com/lynx-family/lynx-ui/pull/196))

- Use the highest resolved sheet snap point as the stable inner layout size. Pure `'fit'` snap point sheets continue to preserve content-driven sizing. ([#196](https://github.com/lynx-family/lynx-ui/pull/196))

- Updated dependencies [[`3932070`](https://github.com/lynx-family/lynx-ui/commit/393207073522e221a79e65c643df2afb329ec931)]:
  - @lynx-js/lynx-ui-common@3.133.1
  - @lynx-js/lynx-ui-dialog@3.133.1
  - @lynx-js/lynx-ui-overlay@3.133.1
  - @lynx-js/lynx-ui-presence@3.133.1

## 3.133.0

### Patch Changes

- Allow `SheetHandle` to render children so consumers can make custom handle visuals the drag target. ([#175](https://github.com/lynx-family/lynx-ui/pull/175))

- Updated dependencies [[`85d2e9d`](https://github.com/lynx-family/lynx-ui/commit/85d2e9d12e9aeee3256856f1be0076524ddb7d8a)]:
  - @lynx-js/lynx-ui-common@3.133.0
  - @lynx-js/lynx-ui-dialog@3.133.0
  - @lynx-js/lynx-ui-overlay@3.133.0
  - @lynx-js/lynx-ui-presence@3.133.0

## 3.131.0

### Minor Changes

- Add `Sheet` side support with `top`, physical `left` / `right`, logical `start` / `end`, width-based drawer snap points, `enableRTL` logical-side resolution, and directional examples. ([#112](https://github.com/lynx-family/lynx-ui/pull/112))

- Default `Sheet` snap points to `['fit']` so sheets fit measured content when `snapPoints` is omitted. ([#131](https://github.com/lynx-family/lynx-ui/pull/131))

### Patch Changes

- Updated dependencies [[`bc167c5`](https://github.com/lynx-family/lynx-ui/commit/bc167c5d03cdb344156e897c4d2d69f95bf7d29b)]:
  - @lynx-js/lynx-ui-common@3.131.0
  - @lynx-js/lynx-ui-dialog@3.131.0
  - @lynx-js/lynx-ui-overlay@3.131.0
  - @lynx-js/lynx-ui-presence@3.131.0

## 3.130.1

### Patch Changes

- Update `@lynx-js/motion` to 0.0.3. ([#106](https://github.com/lynx-family/lynx-ui/pull/106))

## 3.130.0

### Minor Changes

- Add <Sheet> component ([#79](https://github.com/lynx-family/lynx-ui/pull/79))

### Patch Changes

- Fix SheetBackdrop `clickToClose` by disabling event-through. ([#79](https://github.com/lynx-family/lynx-ui/pull/79))

- Rename `SheetContent` inner layer props and remove non-headless default styles. ([#79](https://github.com/lynx-family/lynx-ui/pull/79))

- Updated dependencies [[`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520)]:
  - @lynx-js/lynx-ui-common@3.130.0
  - @lynx-js/lynx-ui-presence@3.130.0
  - @lynx-js/lynx-ui-overlay@3.130.0
  - @lynx-js/lynx-ui-dialog@3.130.0
