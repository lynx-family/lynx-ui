# @lynx-example/lynx-ui-slider

## 0.0.29

### Patch Changes

- Make published `@lynx-example/lynx-ui-*` packages buildable and type-checkable standalone outside the `lynx-ui` monorepo by shipping self-contained `lynx.config.mjs` and `tsconfig.json` files and declaring missing TypeScript development dependencies. ([#442](https://github.com/lynx-family/lynx-ui/pull/442))
- Updated dependencies []:
  - @lynx-js/lynx-ui@3.146.1

## 0.0.28

### Patch Changes

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.146.0

## 0.0.27

### Patch Changes

- Read optional host screen width locally in the Slider and Swiper examples. ([#416](https://github.com/lynx-family/lynx-ui/pull/416))
- Updated dependencies [[`0a08b70`](https://github.com/lynx-family/lynx-ui/commit/0a08b70d66614d14fc4b992388ea2a7d33f125bf)]:
  - @lynx-js/lynx-ui@3.145.0

## 0.0.26

### Patch Changes

- Updated dependencies [[`4f2406b`](https://github.com/lynx-family/lynx-ui/commit/4f2406b31cd37bef66638ef2cafa90a655785b51), [`f2d3078`](https://github.com/lynx-family/lynx-ui/commit/f2d30789adb9163f64f0cefdf9b15f4195289d01), [`e811ab8`](https://github.com/lynx-family/lynx-ui/commit/e811ab8ff1203ae3a77add335a3c080301aebc63), [`f10361c`](https://github.com/lynx-family/lynx-ui/commit/f10361c364c5954c59cfa565a15800f89577167c)]:
  - @lynx-js/lynx-ui@3.144.0

## 0.0.25

### Patch Changes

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

- Refine Slider examples with concise class names, shared formatting utilities, ([#336](https://github.com/lynx-family/lynx-ui/pull/336))
  and focused data and presentation modules.
- Updated dependencies [[`4588802`](https://github.com/lynx-family/lynx-ui/commit/4588802388d8f2b04b2819b50cd165432e8bcdd5), [`1a4ad19`](https://github.com/lynx-family/lynx-ui/commit/1a4ad190993d57425b4c377a7dd63882cc65a8d2), [`18d4559`](https://github.com/lynx-family/lynx-ui/commit/18d4559bde1fff0f316d45f43c1eb47b935f9557), [`e926e76`](https://github.com/lynx-family/lynx-ui/commit/e926e76b8941a8bd4b8948c2b65412304d29eb98), [`dde9dd8`](https://github.com/lynx-family/lynx-ui/commit/dde9dd84d41c19ff3a5d126a0479cf1d117da644)]:
  - @lynx-js/lynx-ui@3.139.0

## 0.0.18

### Patch Changes

- Add ordered two-thumb range selection to `SliderRoot`, including controlled and uncontrolled tuples, indexed thumbs, step snapping, non-crossing drag behavior, and a price-range example. Single and range values share `SliderRootProps<Value>` and `SliderRef<Value>`; React-extracted props and refs use the neutral `SliderValue` shape, while the generic defaults to `number` for existing explicit annotations. ([#285](https://github.com/lynx-family/lynx-ui/pull/285))

- Updated dependencies [[`d294b97`](https://github.com/lynx-family/lynx-ui/commit/d294b976e0bb814c05a5c655ad37b059d7ebdb1f)]:
  - @lynx-js/lynx-ui@3.138.0

## 0.0.17

### Patch Changes

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.137.0

## 0.0.16

### Patch Changes

- Use lynx-ui `ui-active` variants for pressed-state styling across examples. ([#267](https://github.com/lynx-family/lynx-ui/pull/267))

- Refine Slider example theming, dynamic width behavior, and shared demo ([#266](https://github.com/lynx-family/lynx-ui/pull/266))
  primitives to better match LUNA surface semantics and reduce
  duplication.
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

- Publish `@lynx-js/lynx-ui-slider` and expose its primitives from the aggregate entry. ([#176](https://github.com/lynx-family/lynx-ui/pull/176))

- Updated dependencies []:
  - @lynx-js/lynx-ui@3.133.0

## 0.0.6

### Patch Changes

- Initial public release.
