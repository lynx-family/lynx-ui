# @lynx-js/lynx-ui-popover

## 3.146.0

### Minor Changes

- Add `enableRTL` to `PopoverRoot` and `TooltipRoot` to mirror horizontal start/end alignment and cross-axis offsets. ([#423](https://github.com/lynx-family/lynx-ui/pull/423))

### Patch Changes

- Upgrade `@lynx-js/motion` to 0.0.10 so Motion listeners can subscribe when their values initialize late. ([#431](https://github.com/lynx-family/lynx-ui/pull/431))

## 3.144.0

### Patch Changes

- Updated dependencies [[`eabcea1`](https://github.com/lynx-family/lynx-ui/commit/eabcea171a9436a469a66338e3f2f09b4fdea429)]:
  - @lynx-js/lynx-ui-common@3.144.0
  - @lynx-js/lynx-ui-button@3.144.0
  - @lynx-js/lynx-ui-overlay@3.144.0
  - @lynx-js/lynx-ui-presence@3.144.0

## 3.143.0

### Patch Changes

- Include missing README/CHANGELOG/SKILL/LICENSE files in published tarballs and exclude test and workspace-only config files. ([#404](https://github.com/lynx-family/lynx-ui/pull/404))
- Updated dependencies [[`29beec7`](https://github.com/lynx-family/lynx-ui/commit/29beec7b241026010b83c417f7e1d1c961cd4f09)]:
  - @lynx-js/lynx-ui-button@3.143.0
  - @lynx-js/lynx-ui-common@3.143.0
  - @lynx-js/lynx-ui-overlay@3.143.0
  - @lynx-js/lynx-ui-presence@3.143.0

## 3.142.0

### Minor Changes

- Add opt-in motion content with spring and tween transitions, arrow-tip transform ([#384](https://github.com/lynx-family/lynx-ui/pull/384))
  origins, interruption handling, and exit retention.

### Patch Changes

- Accept React 18 and newer types. ReactLynx still defines the compatible versions for each app. ([#383](https://github.com/lynx-family/lynx-ui/pull/383))

- Updated dependencies [[`9bc4636`](https://github.com/lynx-family/lynx-ui/commit/9bc4636f0ce3b3b01a0f577d776c4a52a9926e83), [`49cb3c5`](https://github.com/lynx-family/lynx-ui/commit/49cb3c5b20d9346ff0f8b314367b4c8e354d195d)]:
  - @lynx-js/lynx-ui-presence@3.142.0
  - @lynx-js/lynx-ui-button@3.142.0
  - @lynx-js/lynx-ui-common@3.142.0
  - @lynx-js/lynx-ui-overlay@3.142.0

## 3.141.0

### Minor Changes

- Use the actual width and height of custom arrow object sizes when positioning ([#375](https://github.com/lynx-family/lynx-ui/pull/375))
  and rotating popover arrows. Preserve numeric sizes and default triangle
  geometry, and document corner padding and composition for design systems.

## 3.140.2

### Patch Changes

- Keep default triangle border styles out of custom PopoverArrow containers while preserving arrow positioning and consumer style overrides. ([#374](https://github.com/lynx-family/lynx-ui/pull/374))

## 3.140.1

### Patch Changes

- Updated dependencies [[`20f5316`](https://github.com/lynx-family/lynx-ui/commit/20f531645f7c0e6766269d15129de93f53d9c8ea)]:
  - @lynx-js/lynx-ui-presence@3.140.1

## 3.139.0

### Patch Changes

- Updated dependencies [[`1a4ad19`](https://github.com/lynx-family/lynx-ui/commit/1a4ad190993d57425b4c377a7dd63882cc65a8d2), [`7be1704`](https://github.com/lynx-family/lynx-ui/commit/7be170409acf1720185c1108430fb26da7e613d5)]:
  - @lynx-js/lynx-ui-common@3.139.0
  - @lynx-js/lynx-ui-presence@3.139.0
  - @lynx-js/lynx-ui-button@3.139.0
  - @lynx-js/lynx-ui-overlay@3.139.0

## 3.137.0

### Patch Changes

- Emit declaration imports with explicit ESM-compatible paths. ([#280](https://github.com/lynx-family/lynx-ui/pull/280))

- Updated dependencies [[`064ea4e`](https://github.com/lynx-family/lynx-ui/commit/064ea4e49cd3d0ac5754519cbee43d8ab3040024)]:
  - @lynx-js/lynx-ui-button@3.137.0
  - @lynx-js/lynx-ui-common@3.137.0
  - @lynx-js/lynx-ui-overlay@3.137.0
  - @lynx-js/lynx-ui-presence@3.137.0

## 3.136.0

### Patch Changes

- Namespace built-in CSS class names to prevent collisions with application styles. ([#254](https://github.com/lynx-family/lynx-ui/pull/254))

- Updated dependencies [[`0257f8b`](https://github.com/lynx-family/lynx-ui/commit/0257f8bc9fbe6b8a51df00663c7860827ce468b2)]:
  - @lynx-js/lynx-ui-common@3.136.0
  - @lynx-js/lynx-ui-button@3.136.0
  - @lynx-js/lynx-ui-overlay@3.136.0
  - @lynx-js/lynx-ui-presence@3.136.0

## 3.135.4

### Patch Changes

- Upgrade the Lynx and Rsbuild toolchain dependencies used to build lynx-ui packages. ([#233](https://github.com/lynx-family/lynx-ui/pull/233))

- Updated dependencies [[`753556b`](https://github.com/lynx-family/lynx-ui/commit/753556bc1acb77e05567aba3b8b5ab057b9f670b), [`753556b`](https://github.com/lynx-family/lynx-ui/commit/753556bc1acb77e05567aba3b8b5ab057b9f670b)]:
  - @lynx-js/lynx-ui-button@3.135.4
  - @lynx-js/lynx-ui-common@3.135.4
  - @lynx-js/lynx-ui-overlay@3.135.4
  - @lynx-js/lynx-ui-presence@3.135.4

## 3.135.3

### Patch Changes

- Updated dependencies [[`44c1de6`](https://github.com/lynx-family/lynx-ui/commit/44c1de68cf47e03c5136431a9efea7cbee69e752)]:
  - @lynx-js/lynx-ui-button@3.135.3
  - @lynx-js/lynx-ui-common@3.135.3
  - @lynx-js/lynx-ui-overlay@3.135.3
  - @lynx-js/lynx-ui-presence@3.135.3

## 3.134.0

### Patch Changes

- Updated dependencies [[`92ae41f`](https://github.com/lynx-family/lynx-ui/commit/92ae41f375edc015087c352211a82f582ac1d010)]:
  - @lynx-js/lynx-ui-presence@3.134.0

## 3.133.1

### Patch Changes

- Updated dependencies [[`3932070`](https://github.com/lynx-family/lynx-ui/commit/393207073522e221a79e65c643df2afb329ec931)]:
  - @lynx-js/lynx-ui-button@3.133.1
  - @lynx-js/lynx-ui-common@3.133.1
  - @lynx-js/lynx-ui-overlay@3.133.1
  - @lynx-js/lynx-ui-presence@3.133.1

## 3.133.0

### Patch Changes

- Updated dependencies [[`85d2e9d`](https://github.com/lynx-family/lynx-ui/commit/85d2e9d12e9aeee3256856f1be0076524ddb7d8a)]:
  - @lynx-js/lynx-ui-common@3.133.0
  - @lynx-js/lynx-ui-button@3.133.0
  - @lynx-js/lynx-ui-overlay@3.133.0
  - @lynx-js/lynx-ui-presence@3.133.0

## 3.131.0

### Patch Changes

- Updated dependencies [[`bc167c5`](https://github.com/lynx-family/lynx-ui/commit/bc167c5d03cdb344156e897c4d2d69f95bf7d29b)]:
  - @lynx-js/lynx-ui-common@3.131.0
  - @lynx-js/lynx-ui-button@3.131.0
  - @lynx-js/lynx-ui-overlay@3.131.0
  - @lynx-js/lynx-ui-presence@3.131.0

## 3.130.1

### Patch Changes

- Add debugLog for Popover ([#108](https://github.com/lynx-family/lynx-ui/pull/108))

## 3.130.0

### Minor Changes

- feat: Make the controlled mode and controlled/uncontrolled mixed mode more robust. ([#79](https://github.com/lynx-family/lynx-ui/pull/79))

  - `@lynx-js/lynx-ui-presence`:
    - Refactor `usePresence` to support better mixed controlled mode.
    - Add `debugLog` prop for debugging presence state transitions.
  - `@lynx-js/lynx-ui-popover`:
    - Add `PopoverBackdrop` component.
    - Support robust controlled mode via `isControlled` and `onVisibleChange`.
    - Fix animation/transition cancel event handling.
  - `@lynx-js/lynx-ui-dialog`:
    - Update to use the robust presence logic.

### Patch Changes

- optimize: fix type errors ([#79](https://github.com/lynx-family/lynx-ui/pull/79))

- Update files field in all packages to include LICENSE file. ([#79](https://github.com/lynx-family/lynx-ui/pull/79))

- Updated dependencies [[`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520), [`bc1d954`](https://github.com/lynx-family/lynx-ui/commit/bc1d9544d25c5483f5bf199dd279094b8d669520)]:
  - @lynx-js/lynx-ui-common@3.130.0
  - @lynx-js/lynx-ui-presence@3.130.0
  - @lynx-js/lynx-ui-overlay@3.130.0
  - @lynx-js/lynx-ui-button@3.130.0
