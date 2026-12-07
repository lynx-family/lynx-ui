# @lynx-js/lynx-ui-slider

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

## 3.141.0

### Patch Changes

- Fix Web slider dragging in offset or scaled lynx-view containers, including iframe embeds, and continue tracking within the lynx-view after the pointer leaves the slider. Keep Web gesture styles and additional event listeners off native platforms. ([#379](https://github.com/lynx-family/lynx-ui/pull/379))

## 3.139.0

### Patch Changes

- Updated dependencies [[`1a4ad19`](https://github.com/lynx-family/lynx-ui/commit/1a4ad190993d57425b4c377a7dd63882cc65a8d2)]:
  - @lynx-js/lynx-ui-common@3.139.0

## 3.138.0

### Minor Changes

- Add ordered two-thumb range selection to `SliderRoot`, including controlled and uncontrolled tuples, indexed thumbs, step snapping, non-crossing drag behavior, and a price-range example. Single and range values share `SliderRootProps<Value>` and `SliderRef<Value>`; React-extracted props and refs use the neutral `SliderValue` shape, while the generic defaults to `number` for existing explicit annotations. ([#285](https://github.com/lynx-family/lynx-ui/pull/285))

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

- Updated dependencies [[`44c1de6`](https://github.com/lynx-family/lynx-ui/commit/44c1de68cf47e03c5136431a9efea7cbee69e752)]:
  - @lynx-js/lynx-ui-common@3.135.3

## 3.133.1

### Patch Changes

- Fix slider bounds measurement when Android transform props are applied. ([#195](https://github.com/lynx-family/lynx-ui/pull/195))

- Updated dependencies [[`3932070`](https://github.com/lynx-family/lynx-ui/commit/393207073522e221a79e65c643df2afb329ec931)]:
  - @lynx-js/lynx-ui-common@3.133.1

## 3.133.0

### Patch Changes

- Publish `@lynx-js/lynx-ui-slider` and expose its primitives from the aggregate entry. ([#176](https://github.com/lynx-family/lynx-ui/pull/176))

- Updated dependencies [[`85d2e9d`](https://github.com/lynx-family/lynx-ui/commit/85d2e9d12e9aeee3256856f1be0076524ddb7d8a)]:
  - @lynx-js/lynx-ui-common@3.133.0

## 3.132.0

- Introduced primitives-first slider components:
  - `SliderRoot`
  - `SliderTrack`
  - `SliderIndicator`
  - `SliderThumb`
