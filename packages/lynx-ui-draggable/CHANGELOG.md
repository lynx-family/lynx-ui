# @lynx-js/lynx-ui-draggable

## 3.146.1

### Patch Changes

- Release detached views after dragging or scrolling by keeping only the input data needed to calculate movement and velocity. ([#438](https://github.com/lynx-family/lynx-ui/pull/438))

## 3.144.0

### Patch Changes

- Updated dependencies [[`eabcea1`](https://github.com/lynx-family/lynx-ui/commit/eabcea171a9436a469a66338e3f2f09b4fdea429)]:
  - @lynx-js/lynx-ui-common@3.144.0

## 3.143.0

### Patch Changes

- Include missing README/CHANGELOG/SKILL/LICENSE files in published tarballs and exclude test and workspace-only config files. ([#404](https://github.com/lynx-family/lynx-ui/pull/404))
- Updated dependencies [[`29beec7`](https://github.com/lynx-family/lynx-ui/commit/29beec7b241026010b83c417f7e1d1c961cd4f09)]:
  - @lynx-js/lynx-ui-common@3.143.0

## 3.142.0

### Patch Changes

- Accept React 18 and newer types. ReactLynx still defines the compatible versions for each app. ([#383](https://github.com/lynx-family/lynx-ui/pull/383))

- Updated dependencies [[`49cb3c5`](https://github.com/lynx-family/lynx-ui/commit/49cb3c5b20d9346ff0f8b314367b4c8e354d195d)]:
  - @lynx-js/lynx-ui-common@3.142.0

## 3.140.1

### Patch Changes

- Add PascalCase names for public hook types and normalize supporting type names, ([#355](https://github.com/lynx-family/lynx-ui/pull/355))
  retaining deprecated aliases for existing public names.

## 3.140.0

### Patch Changes

- Render only the active Sortable drag overlay and keep item gesture handlers ([#278](https://github.com/lynx-family/lynx-ui/pull/278))
  stable across reorders. Measure only the scroll boundary and active item, and
  reset dirty item visuals in the same commit as the new order.

  Expose individual `useDraggable` actions for precise hook dependencies while
  preserving the existing `utils` alias.

## 3.139.0

### Patch Changes

- Updated dependencies [[`1a4ad19`](https://github.com/lynx-family/lynx-ui/commit/1a4ad190993d57425b4c377a7dd63882cc65a8d2)]:
  - @lynx-js/lynx-ui-common@3.139.0

## 3.137.0

### Patch Changes

- Emit declaration imports with explicit ESM-compatible paths. ([#280](https://github.com/lynx-family/lynx-ui/pull/280))

- Updated dependencies [[`064ea4e`](https://github.com/lynx-family/lynx-ui/commit/064ea4e49cd3d0ac5754519cbee43d8ab3040024)]:
  - @lynx-js/lynx-ui-common@3.137.0

## 3.136.0

### Patch Changes

- Updated dependencies [[`0257f8b`](https://github.com/lynx-family/lynx-ui/commit/0257f8bc9fbe6b8a51df00663c7860827ce468b2)]:
  - @lynx-js/lynx-ui-common@3.136.0

## 3.135.4

### Patch Changes

- Upgrade the Lynx and Rsbuild toolchain dependencies used to build lynx-ui packages. ([#233](https://github.com/lynx-family/lynx-ui/pull/233))

- Updated dependencies [[`753556b`](https://github.com/lynx-family/lynx-ui/commit/753556bc1acb77e05567aba3b8b5ab057b9f670b)]:
  - @lynx-js/lynx-ui-common@3.135.4

## 3.135.3

### Patch Changes

- Update `@lynx-js/react-use` to 0.2.2. ([#228](https://github.com/lynx-family/lynx-ui/pull/228))

- Updated dependencies [[`44c1de6`](https://github.com/lynx-family/lynx-ui/commit/44c1de68cf47e03c5136431a9efea7cbee69e752)]:
  - @lynx-js/lynx-ui-common@3.135.3

## 3.133.1

### Patch Changes

- Improve Web and desktop touch compatibility by routing `onTouchStart`, ([#200](https://github.com/lynx-family/lynx-ui/pull/200))
  `onTouchMove`, `onTouchEnd`, and `onTouchCancel` through shared touch
  emulation.
- Updated dependencies [[`3932070`](https://github.com/lynx-family/lynx-ui/commit/393207073522e221a79e65c643df2afb329ec931)]:
  - @lynx-js/lynx-ui-common@3.133.1

## 3.133.0

### Patch Changes

- Updated dependencies [[`85d2e9d`](https://github.com/lynx-family/lynx-ui/commit/85d2e9d12e9aeee3256856f1be0076524ddb7d8a)]:
  - @lynx-js/lynx-ui-common@3.133.0

## 3.131.0

### Patch Changes

- Updated dependencies [[`bc167c5`](https://github.com/lynx-family/lynx-ui/commit/bc167c5d03cdb344156e897c4d2d69f95bf7d29b)]:
  - @lynx-js/lynx-ui-common@3.131.0

## 3.130.0

### Patch Changes

- Update files field in all packages to include LICENSE file. ([#79](https://github.com/lynx-family/lynx-ui/pull/79))

- Updated dependencies [[`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520)]:
  - @lynx-js/lynx-ui-common@3.130.0
