# @lynx-js/lynx-ui-common

## 3.144.0

### Patch Changes

- Upgrade gesture-runtime to 2.1.3 so gesture consumers can share the same runtime version. Accept the runtime GestureKind interface for scrolling gesture props, including typed native gestures and gesture compositions. ([#405](https://github.com/lynx-family/lynx-ui/pull/405))

## 3.143.0

### Patch Changes

- Include missing README/CHANGELOG/SKILL/LICENSE files in published tarballs and exclude test and workspace-only config files. ([#404](https://github.com/lynx-family/lynx-ui/pull/404))

## 3.142.0

### Patch Changes

- Accept React 18 and newer types. ReactLynx still defines the compatible versions for each app. ([#383](https://github.com/lynx-family/lynx-ui/pull/383))

## 3.139.0

### Patch Changes

- Correct generated API types for scroll callbacks and union-valued arrays. ([#273](https://github.com/lynx-family/lynx-ui/pull/273))

## 3.137.0

### Patch Changes

- Emit declaration imports with explicit ESM-compatible paths. ([#280](https://github.com/lynx-family/lynx-ui/pull/280))

## 3.136.0

### Patch Changes

- Exclude test modules from compiled package output. ([#255](https://github.com/lynx-family/lynx-ui/pull/255))

## 3.135.4

### Patch Changes

- Upgrade the Lynx and Rsbuild toolchain dependencies used to build lynx-ui packages. ([#233](https://github.com/lynx-family/lynx-ui/pull/233))

## 3.135.3

### Patch Changes

- Update `@lynx-js/react-use` to 0.2.2. ([#228](https://github.com/lynx-family/lynx-ui/pull/228))

## 3.133.1

### Patch Changes

- Improve Web and desktop touch compatibility by routing `onTouchStart`, ([#200](https://github.com/lynx-family/lynx-ui/pull/200))
  `onTouchMove`, `onTouchEnd`, and `onTouchCancel` through shared touch
  emulation.

## 3.133.0

### Minor Changes

- Add an experimental `usePreCommit` hook for running main-thread work before native commit. ([#188](https://github.com/lynx-family/lynx-ui/pull/188))

## 3.131.0

### Minor Changes

- Migrate bounce and refresh hooks from common to ScrollView and FeedList. ([#119](https://github.com/lynx-family/lynx-ui/pull/119))

  **BREAKING CHANGE**: `useBounce` and `useRefreshAndBounce` hooks are no longer exported from `@lynx-js/lynx-ui-common`.

## 3.130.0

### Patch Changes

- Fix an issue where using ReactiveValue causes an MTS error ([#79](https://github.com/lynx-family/lynx-ui/pull/79))

- Migrate away from `@/` imports. ([#79](https://github.com/lynx-family/lynx-ui/pull/79))

- optimize: fix type errors ([#79](https://github.com/lynx-family/lynx-ui/pull/79))

- Update files field in all packages to include LICENSE file. ([#79](https://github.com/lynx-family/lynx-ui/pull/79))

- fix: add a default fallback for dragEndVelocity for useRefresh. ([#79](https://github.com/lynx-family/lynx-ui/pull/79))

- fix: add a default fallback for dragEndVelocity; otherwise the condition is invalid when the user clicks LynxView to skip to another page. ([#79](https://github.com/lynx-family/lynx-ui/pull/79))
