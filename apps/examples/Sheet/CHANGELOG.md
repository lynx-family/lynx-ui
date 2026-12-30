# @lynx-example/lynx-ui-sheet

## 0.0.29

### Patch Changes

- Make published `@lynx-example/lynx-ui-*` packages buildable and type-checkable standalone outside the `lynx-ui` monorepo by shipping self-contained `lynx.config.mjs` and `tsconfig.json` files and declaring missing TypeScript development dependencies. ([#442](https://github.com/lynx-family/lynx-ui/pull/442))
- Updated dependencies []:
  - @lynx-js/lynx-ui@3.146.1

## 0.0.28

### Patch Changes

- Upgrade `@lynx-js/motion` to 0.0.10 so Motion listeners can subscribe when their values initialize late. ([#431](https://github.com/lynx-family/lynx-ui/pull/431))
- Updated dependencies []:
  - @lynx-js/lynx-ui@3.146.0

## 0.0.27

### Patch Changes

- Add a foldable article Sheet example with pane sizing, safe content, and a fullscreen transition. ([#419](https://github.com/lynx-family/lynx-ui/pull/419))
  
  Improve the Sheet examples in Web previews by keeping controls reachable, fitting the host pane to the preview, and opening the safe-area reader on demand.
  
  Keep the foldable launch buttons above the first snap point and use a raised L.U.N.A surface for the panel so it reads clearly against the background.
- Updated dependencies [[`0a08b70`](https://github.com/lynx-family/lynx-ui/commit/0a08b70d66614d14fc4b992388ea2a7d33f125bf)]:
  - @lynx-js/lynx-ui@3.145.0

## 0.0.26

### Patch Changes

- Add self-contained `SheetBody` with four-sided hardware-clipped `viewportInsets` (including RTL `start` and `end`), `bodyViewProps`, kebab-case inline fit bounds, multi-body subscription, and a constant view hierarchy that never remounts children across inset or snap changes. ([#400](https://github.com/lynx-family/lynx-ui/pull/400))

- Add optional `SheetPositioner` for local viewports with `insets`, optional `width` and `height`, automatic host measurement, `onSizeChange`, and sibling `SheetBackdrop` hit-testing. ([#397](https://github.com/lynx-family/lynx-ui/pull/397))

- Add examples for coordinated Sheet scrolling and a pinned footer. ([#387](https://github.com/lynx-family/lynx-ui/pull/387))

- Add opt-in `useSheetSurface({ frame, cornerRadius })` and `SheetSurfaceHandle` (`surface` prop on `SheetContent` and `SheetNestedScrollContent`) for floating constraint frames (`insets`, `width`, `maxWidth`, `align`), exposed corner radii with unified replace semantics, hardware dual-translate surface clipping, and synchronous main-thread `SheetSurfaceController` updates (`setFrame`, `setCornerRadius`, `getViewportSize`) with zero bundle cost when unused. ([#388](https://github.com/lynx-family/lynx-ui/pull/388))
  
  Expose main-thread transition callbacks on `SheetRoot` (`main-thread:onSnapStart`, `main-thread:onDragStart`, `main-thread:onPositionChange`, and `main-thread:onPresenceChange`), and add `Attached`, `Floating`, `FloatingFit`, `SurfaceRef`, and `Transition` examples.
- Updated dependencies [[`4f2406b`](https://github.com/lynx-family/lynx-ui/commit/4f2406b31cd37bef66638ef2cafa90a655785b51), [`f2d3078`](https://github.com/lynx-family/lynx-ui/commit/f2d30789adb9163f64f0cefdf9b15f4195289d01), [`e811ab8`](https://github.com/lynx-family/lynx-ui/commit/e811ab8ff1203ae3a77add335a3c080301aebc63), [`f10361c`](https://github.com/lynx-family/lynx-ui/commit/f10361c364c5954c59cfa565a15800f89577167c)]:
  - @lynx-js/lynx-ui@3.144.0

## 0.0.25

### Patch Changes

- Include missing README/CHANGELOG/SKILL/LICENSE files in published tarballs and exclude test and workspace-only config files. ([#404](https://github.com/lynx-family/lynx-ui/pull/404))
- Updated dependencies [[`29beec7`](https://github.com/lynx-family/lynx-ui/commit/29beec7b241026010b83c417f7e1d1c961cd4f09), [`b064123`](https://github.com/lynx-family/lynx-ui/commit/b06412353b5db6316aabe6ad6c6100c6fd7e055b)]:
  - @lynx-js/lynx-ui@3.143.0

## 0.0.24

### Patch Changes

- Updated dependencies [[`9bc4636`](https://github.com/lynx-family/lynx-ui/commit/9bc4636f0ce3b3b01a0f577d776c4a52a9926e83), [`49cb3c5`](https://github.com/lynx-family/lynx-ui/commit/49cb3c5b20d9346ff0f8b314367b4c8e354d195d)]:
  - @lynx-js/lynx-ui@3.142.0
  - @lynx-js/luna-styles@0.2.3

## 0.0.23

### Patch Changes

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.141.0

## 0.0.22

### Patch Changes

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.140.2

## 0.0.21

### Patch Changes

- Updated dependencies [[`20f5316`](https://github.com/lynx-family/lynx-ui/commit/20f531645f7c0e6766269d15129de93f53d9c8ea), [`20f5316`](https://github.com/lynx-family/lynx-ui/commit/20f531645f7c0e6766269d15129de93f53d9c8ea)]:
  - @lynx-js/lynx-ui@3.140.1

## 0.0.20

### Patch Changes

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.140.0

## 0.0.19

### Patch Changes

- Enable web bundle output. ([#321](https://github.com/lynx-family/lynx-ui/pull/321))

- Updated dependencies [[`4588802`](https://github.com/lynx-family/lynx-ui/commit/4588802388d8f2b04b2819b50cd165432e8bcdd5), [`1a4ad19`](https://github.com/lynx-family/lynx-ui/commit/1a4ad190993d57425b4c377a7dd63882cc65a8d2), [`18d4559`](https://github.com/lynx-family/lynx-ui/commit/18d4559bde1fff0f316d45f43c1eb47b935f9557), [`e926e76`](https://github.com/lynx-family/lynx-ui/commit/e926e76b8941a8bd4b8948c2b65412304d29eb98), [`dde9dd8`](https://github.com/lynx-family/lynx-ui/commit/dde9dd84d41c19ff3a5d126a0479cf1d117da644)]:
  - @lynx-js/lynx-ui@3.139.0

## 0.0.18

### Patch Changes

- Updated dependencies [[`d294b97`](https://github.com/lynx-family/lynx-ui/commit/d294b976e0bb814c05a5c655ad37b059d7ebdb1f)]:
  - @lynx-js/lynx-ui@3.138.0

## 0.0.17

### Patch Changes

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.137.0

## 0.0.16

### Patch Changes

- Updated dependencies [[`4214d92`](https://github.com/lynx-family/lynx-ui/commit/4214d923421d0a61ecd0b7cbf9a7a44acaff8d2a)]:
  - @lynx-js/lynx-ui@3.136.0
  - @lynx-js/luna-styles@0.2.2

## 0.0.15

### Patch Changes

- Rebuild the examples with the upgraded Lynx, Rspeedy, and Rsbuild toolchain. ([#233](https://github.com/lynx-family/lynx-ui/pull/233))

- Updated dependencies [[`f80b5cc`](https://github.com/lynx-family/lynx-ui/commit/f80b5ccecd8444ac06428f30475eb14d764ce8d7), [`753556b`](https://github.com/lynx-family/lynx-ui/commit/753556bc1acb77e05567aba3b8b5ab057b9f670b)]:
  - @lynx-js/luna-styles@0.2.1
  - @lynx-js/lynx-ui@3.135.4

## 0.0.14

### Patch Changes

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.135.3

## 0.0.13

### Patch Changes

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.135.2

## 0.0.12

### Patch Changes

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.135.1

## 0.0.11

### Patch Changes

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.135.0

## 0.0.10

### Patch Changes

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.134.0

## 0.0.9

### Patch Changes

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.133.2

## 0.0.8

### Patch Changes

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.133.1
  - @lynx-js/luna-styles@0.2.0

## 0.0.7

### Patch Changes

- Fix non-luna CSS vars. ([#180](https://github.com/lynx-family/lynx-ui/pull/180))

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.133.0

## 0.0.6

### Patch Changes

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.132.0

## 0.0.5

### Patch Changes

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.131.1

## 0.0.4

### Patch Changes

- Updated dependencies [[`c476c26`](https://github.com/lynx-family/lynx-ui/commit/c476c268e42c5116745c1c5be96556714532bdab), [`1778e64`](https://github.com/lynx-family/lynx-ui/commit/1778e644dc0910766d86c1422237c1341e8c726c)]:
  - @lynx-js/lynx-ui@3.131.0

## 0.0.3

### Patch Changes

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.130.1

## 0.0.2

### Patch Changes

- Include variant source files and shared directories in published packages ([#101](https://github.com/lynx-family/lynx-ui/pull/101))

- Adjust example styles to improve clarity in screen recordings. ([#102](https://github.com/lynx-family/lynx-ui/pull/102))

## 0.0.1

### Patch Changes

- Initial release.
