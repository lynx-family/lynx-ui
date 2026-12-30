# @lynx-js/lynx-ui-scroll-view

## 3.146.1

### Patch Changes

- Release detached views after dragging or scrolling by keeping only the input data needed to calculate movement and velocity. ([#438](https://github.com/lynx-family/lynx-ui/pull/438))

## 3.144.0

### Patch Changes

- Upgrade gesture-runtime to 2.1.3 so gesture consumers can share the same runtime version. Accept the runtime GestureKind interface for scrolling gesture props, including typed native gestures and gesture compositions. ([#405](https://github.com/lynx-family/lynx-ui/pull/405))
- Updated dependencies [[`eabcea1`](https://github.com/lynx-family/lynx-ui/commit/eabcea171a9436a469a66338e3f2f09b4fdea429)]:
  - @lynx-js/lynx-ui-common@3.144.0
  - @lynx-js/lynx-ui-lazy-component@3.144.0

## 3.143.0

### Patch Changes

- Include missing README/CHANGELOG/SKILL/LICENSE files in published tarballs and exclude test and workspace-only config files. ([#404](https://github.com/lynx-family/lynx-ui/pull/404))
- Updated dependencies [[`29beec7`](https://github.com/lynx-family/lynx-ui/commit/29beec7b241026010b83c417f7e1d1c961cd4f09)]:
  - @lynx-js/lynx-ui-common@3.143.0
  - @lynx-js/lynx-ui-lazy-component@3.143.0

## 3.142.0

### Patch Changes

- Accept React 18 and newer types. ReactLynx still defines the compatible versions for each app. ([#383](https://github.com/lynx-family/lynx-ui/pull/383))

- Updated dependencies [[`49cb3c5`](https://github.com/lynx-family/lynx-ui/commit/49cb3c5b20d9346ff0f8b314367b4c8e354d195d)]:
  - @lynx-js/lynx-ui-common@3.142.0
  - @lynx-js/lynx-ui-lazy-component@3.142.0

## 3.140.1

### Patch Changes

- Keep implementation-only component signatures out of public documentation ([#355](https://github.com/lynx-family/lynx-ui/pull/355))
  types.

- Add PascalCase names for public hook types and normalize supporting type names, ([#355](https://github.com/lynx-family/lynx-ui/pull/355))
  retaining deprecated aliases for existing public names.
- Updated dependencies [[`20f5316`](https://github.com/lynx-family/lynx-ui/commit/20f531645f7c0e6766269d15129de93f53d9c8ea)]:
  - @lynx-js/lynx-ui-lazy-component@3.140.1

## 3.139.0

### Patch Changes

- Correct generated API types for scroll callbacks and union-valued arrays. ([#273](https://github.com/lynx-family/lynx-ui/pull/273))

- Updated dependencies [[`1a4ad19`](https://github.com/lynx-family/lynx-ui/commit/1a4ad190993d57425b4c377a7dd63882cc65a8d2)]:
  - @lynx-js/lynx-ui-common@3.139.0
  - @lynx-js/lynx-ui-lazy-component@3.139.0

## 3.137.0

### Minor Changes

- Add an `enableNewArch` option that defaults to `true` on Lynx SDK 4.3 and newer, and uses native scroll-view bounces across Android, iOS, and Harmony while preserving custom bounce items, threshold callbacks, stable overscroll alignment, and radius-aware clipping. ([#261](https://github.com/lynx-family/lynx-ui/pull/261))

### Patch Changes

- Emit declaration imports with explicit ESM-compatible paths. ([#280](https://github.com/lynx-family/lynx-ui/pull/280))

- Updated dependencies [[`064ea4e`](https://github.com/lynx-family/lynx-ui/commit/064ea4e49cd3d0ac5754519cbee43d8ab3040024)]:
  - @lynx-js/lynx-ui-common@3.137.0
  - @lynx-js/lynx-ui-lazy-component@3.137.0

## 3.136.0

### Patch Changes

- Updated dependencies [[`0257f8b`](https://github.com/lynx-family/lynx-ui/commit/0257f8bc9fbe6b8a51df00663c7860827ce468b2), [`64e2795`](https://github.com/lynx-family/lynx-ui/commit/64e2795c6cff3d53fd0f616d67d1f5eecb9956e9)]:
  - @lynx-js/lynx-ui-common@3.136.0
  - @lynx-js/lynx-ui-lazy-component@3.136.0

## 3.135.4

### Patch Changes

- Upgrade the Lynx and Rsbuild toolchain dependencies used to build lynx-ui packages. ([#233](https://github.com/lynx-family/lynx-ui/pull/233))

- Updated dependencies [[`753556b`](https://github.com/lynx-family/lynx-ui/commit/753556bc1acb77e05567aba3b8b5ab057b9f670b)]:
  - @lynx-js/lynx-ui-common@3.135.4
  - @lynx-js/lynx-ui-lazy-component@3.135.4

## 3.135.3

### Patch Changes

- Updated dependencies [[`44c1de6`](https://github.com/lynx-family/lynx-ui/commit/44c1de68cf47e03c5136431a9efea7cbee69e752)]:
  - @lynx-js/lynx-ui-common@3.135.3
  - @lynx-js/lynx-ui-lazy-component@3.135.3

## 3.135.2

### Patch Changes

- Forward experimental nested scroll behavior props to the underlying scroll-view element. ([#226](https://github.com/lynx-family/lynx-ui/pull/226))

## 3.133.1

### Patch Changes

- Improve Web and desktop touch compatibility by routing `onTouchStart`, ([#200](https://github.com/lynx-family/lynx-ui/pull/200))
  `onTouchMove`, `onTouchEnd`, and `onTouchCancel` through shared touch
  emulation.
- Updated dependencies [[`3932070`](https://github.com/lynx-family/lynx-ui/commit/393207073522e221a79e65c643df2afb329ec931)]:
  - @lynx-js/lynx-ui-common@3.133.1
  - @lynx-js/lynx-ui-lazy-component@3.133.1

## 3.133.0

### Minor Changes

- Support onWheel events on ScrollView and List for PC ([#184](https://github.com/lynx-family/lynx-ui/pull/184))

### Patch Changes

- Add a default `z-index: 0` to the underlying `scroll-view` element. ([#179](https://github.com/lynx-family/lynx-ui/pull/179))

- Updated dependencies [[`85d2e9d`](https://github.com/lynx-family/lynx-ui/commit/85d2e9d12e9aeee3256856f1be0076524ddb7d8a)]:
  - @lynx-js/lynx-ui-common@3.133.0
  - @lynx-js/lynx-ui-lazy-component@3.133.0

## 3.132.0

### Minor Changes

- Add `enableRTL` support for horizontal bounce and refresh interactions. ([#160](https://github.com/lynx-family/lynx-ui/pull/160))

## 3.131.0

### Minor Changes

- Migrate bounce and refresh hooks from common to ScrollView and FeedList. ([#119](https://github.com/lynx-family/lynx-ui/pull/119))

  **BREAKING CHANGE**: `useBounce` and `useRefreshAndBounce` hooks are no longer exported from `@lynx-js/lynx-ui-common`.

### Patch Changes

- Updated dependencies [[`bc167c5`](https://github.com/lynx-family/lynx-ui/commit/bc167c5d03cdb344156e897c4d2d69f95bf7d29b)]:
  - @lynx-js/lynx-ui-common@3.131.0
  - @lynx-js/lynx-ui-lazy-component@3.131.0

## 3.130.0

### Minor Changes

- Add `iosScrollsToTop` prop, mapped to underlying ios-scrolls-to-top in <list/>. Only passed down when explicitly provided. ([#79](https://github.com/lynx-family/lynx-ui/pull/79))

  Add `enableScroll` prop to `ScrollView`, mapped to underlying `enable-scroll` on <scroll-view/>. Default is `true`.

### Patch Changes

- optimize: fix type errors ([#79](https://github.com/lynx-family/lynx-ui/pull/79))

- Update files field in all packages to include LICENSE file. ([#79](https://github.com/lynx-family/lynx-ui/pull/79))

- Fix `scrollOrientation` prop by making it optional instead of required. ([#79](https://github.com/lynx-family/lynx-ui/pull/79))

- Updated dependencies [[`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520)]:
  - @lynx-js/lynx-ui-common@3.130.0
  - @lynx-js/lynx-ui-lazy-component@3.130.0
