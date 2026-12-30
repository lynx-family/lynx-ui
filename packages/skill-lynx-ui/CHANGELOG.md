# @lynx-js/skill-lynx-ui

## 3.133.15

### Patch Changes

- Use clean lynxjs.org URLs under `/next/ui/` in the component index and reference guides. ([#440](https://github.com/lynx-family/lynx-ui/pull/440))

## 3.133.14

### Patch Changes

- Add a composable Tooltip with anchored placement, arrow support, and optional entry and exit motion. ([#418](https://github.com/lynx-family/lynx-ui/pull/418))

- Resolve source-relative references in generated component API guides and identify the component package for imports. ([#414](https://github.com/lynx-family/lynx-ui/pull/414))

## 3.133.13

### Patch Changes

- Include missing README/CHANGELOG/SKILL/LICENSE files in published tarballs and exclude test and workspace-only config files. ([#404](https://github.com/lynx-family/lynx-ui/pull/404))

- Add Toast guidance and generated component references to the Lynx UI skill. ([#286](https://github.com/lynx-family/lynx-ui/pull/286))

## 3.133.12

### Patch Changes

- Update generated lynx-ui skill references. ([#198](https://github.com/lynx-family/lynx-ui/pull/198))

## 3.133.11

### Patch Changes

- Clarify that a normal List viewport needs an explicit CSS or style height. Replace obsolete listMaxHeight guidance with a separate explanation of listMaxSize for content-adaptive limits along the scroll axis. ([#376](https://github.com/lynx-family/lynx-ui/pull/376))

- Clarify Swiper viewport sizing and styling guidance, and use consistent dimensions in skill examples and custom animations. ([#380](https://github.com/lynx-family/lynx-ui/pull/380))

## 3.133.10

### Patch Changes

- Update generated lynx-ui skill references. ([#198](https://github.com/lynx-family/lynx-ui/pull/198))

## 3.133.9

### Patch Changes

- Add DeferredComponent usage guidance, API references, example sources, and component selection routing. ([#301](https://github.com/lynx-family/lynx-ui/pull/301))

- Add composable TabGroup primitives for tab navigation and animated indicators. ([#273](https://github.com/lynx-family/lynx-ui/pull/273))

- Add a data-driven ViewPager with generated native page items, exposure-driven lazy rendering, native-ref imperative selection, shared and per-item native props, and a root `id`. ([#277](https://github.com/lynx-family/lynx-ui/pull/277))

- Add ScrollCoordinator with collapsible headers, persistent toolbars, nested scrolling, and whole-page or per-page refresh using the public native elements. Align refresh configuration, callbacks, and start/finish methods with FeedList while keeping the implementation independent. Include aggregate exports, API documentation, and component guidance. ([#323](https://github.com/lynx-family/lynx-ui/pull/323))

- Add TabsPanel with ViewPager integration for synchronized tab selection and swipeable content. ([#290](https://github.com/lynx-family/lynx-ui/pull/290))

## 3.133.8

### Patch Changes

- Add ordered two-thumb range selection to `SliderRoot`, including controlled and uncontrolled tuples, indexed thumbs, step snapping, non-crossing drag behavior, and a price-range example. Single and range values share `SliderRootProps<Value>` and `SliderRef<Value>`; React-extracted props and refs use the neutral `SliderValue` shape, while the generic defaults to `number` for existing explicit annotations. ([#285](https://github.com/lynx-family/lynx-ui/pull/285))

- Add Input and TextArea skill guidance covering value synchronization, native ([#293](https://github.com/lynx-family/lynx-ui/pull/293))
  editing behavior, selection, and keyboard-aware layouts, including the Android
  Activity soft input mode prerequisite for keyboard avoidance.

## 3.133.7

### Patch Changes

- Use lynx-ui `ui-active` variants for pressed-state styling across examples. ([#267](https://github.com/lynx-family/lynx-ui/pull/267))

- Refresh generated skill references to reflect updated Swiper, Slider, ([#266](https://github.com/lynx-family/lynx-ui/pull/266))
  FeedList, and ScrollView example implementations.

- Add the headless InputOTP and InputOTPSlot primitives with four- and six-character ([#241](https://github.com/lynx-family/lynx-ui/pull/241))
  input, controlled and uncontrolled state, input filtering, completion callbacks,
  state styling hooks, examples, and skill references. InputOTP requires Lynx SDK
  4.0 or newer.

## 3.133.6

### Patch Changes

- Align the skill package's development and test dependencies with the workspace catalog. ([#233](https://github.com/lynx-family/lynx-ui/pull/233))

## 3.133.5

### Patch Changes

- Update generated lynx-ui skill references. ([#198](https://github.com/lynx-family/lynx-ui/pull/198))

## 3.133.4

### Patch Changes

- Align lynx-ui skill eval definitions with the marketplace validation schema. ([#218](https://github.com/lynx-family/lynx-ui/pull/218))

## 3.133.3

### Patch Changes

- Enrich the Lynx UI skill package with bundled routing references and eval coverage. ([#202](https://github.com/lynx-family/lynx-ui/pull/202))

- Add trigger eval coverage to the lynx-ui skill package. ([#215](https://github.com/lynx-family/lynx-ui/pull/215))

## 3.133.2

### Patch Changes

- Update generated lynx-ui skill references. ([#198](https://github.com/lynx-family/lynx-ui/pull/198))

## 3.133.1

### Patch Changes

- Update generated lynx-ui skill references. ([#198](https://github.com/lynx-family/lynx-ui/pull/198))

## 3.133.0

### Minor Changes

- Add the initial skill package for curated lynx-ui component references. ([#181](https://github.com/lynx-family/lynx-ui/pull/181))

## 3.132.0

- Add the initial `@lynx-js/skill-lynx-ui` package for curated component skill references.
