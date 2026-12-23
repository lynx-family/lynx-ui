# @lynx-js/lynx-ui-composition

[简体中文](README_zh.md)

This private workspace pairs each lynx-ui component with a LynXML composition. Each component directory contains a main-thread factory in `index.js` and runnable pages under `examples/`. The primary page is `examples/basic.js`. Pages reuse the styles and sample data from [apps/examples](../../apps/examples) where applicable.

## Run an example

From the repository root, after `pnpm install`, run the following commands.

```sh
pnpm turbo build --filter=@lynx-js/lynx-ui-composition
pnpm --filter @lynx-js/lynx-ui-composition test
adb reverse tcp:18771 tcp:18771
python3 -m http.server 18771 --bind 127.0.0.1 --directory packages/lynx-ui-composition/dist
```

Open `http://127.0.0.1:18771/tooltip.lynxml` in an Android host with LynXML support. Replace `tooltip` with any composition directory name. The generated pages target engine version 4.2 and require the native elements used by each example.

Compare each primary page with its corresponding `Basic` example. [ScrollCoordinator](scroll-coordinator/examples/basic.js) follows [ScrollCoordinator/List](../../apps/examples/ScrollCoordinator/List). [Overlay](overlay/examples/basic.js) and [Presence](presence/examples/basic.js) demonstrate the [Dialog/Basic](../../apps/examples/Dialog/Basic) interaction independently.

## Example discovery

The build produces 136 pages for 28 factories. They cover the 133 entries enabled in the example registry and independent Overlay, Portal and Presence demonstrations. The test suite compares the JavaScript entry files with the enabled entries in each example configuration.

The build discovers each `.js` file directly under `examples/`. [Slider Basic](slider/examples/basic.js) produces `dist/slider.lynxml`, and [PriceRange](slider/examples/price-range.js) produces `dist/slider-price-range.lynxml`. The [shared PreCommitHook page](shared/examples/pre-commit-hook.js) keeps the public name `dist/common-pre-commit-hook.lynxml`.

Place helpers used by one component’s examples in its `examples/shared/` directory, as in [Sheet](sheet/examples/shared/demo.js). Put helpers shared across components in the [workspace’s `examples/shared/` directory](examples/shared/). These files do not generate pages.

The entries call composition factories directly and reuse styles, data and plain utilities from `apps/examples`. The build rejects JSX, TSX and React imports. The resulting LynXML contains the page script and styles. Keyboard avoidance and deferred mounting also use the background runtime. Check gestures, animations and list recycling against the ReactLynx examples in a native host.

## Using the standalone components

`createScrollView` and `createFeedList` accept `bounceableOptions` as a boolean or an object. Set `enableBounces` and pass the edge nodes as `upperBounceItem` and `lowerBounceItem`. Use `startBounceTriggerDistance` and `endBounceTriggerDistance` to control `onScrollToBounces({ direction })`. Mount `element` and use `scrollElement` for the native scroll node when a wrapper is present. See [native bounce events](scroll-view/examples/native-use-bounces.js) and [horizontal lists](feed-list/examples/shared/demo.js).

[ScrollCoordinator](scroll-coordinator/examples/refresh-coordinator.js) and [FeedList](scroll-coordinator/examples/refresh-page.js) accept `refreshOptions` and expose `startRefresh()` and `finishRefresh()`. The refresh header takes priority over the upper bounce item. For [nested Sheet gestures](sheet/examples/gesture-list.js), pass the list or scroll controller as `scroll`. Its owner remains responsible for destroying it.

Pass a [fixed footer](sheet/examples/gesture-fixed-footer.js) as `footer` and reserve its measured height with `onFooterHeightChange`. For [safe areas](sheet/examples/safe-area.js), create a body with `createSheetBody({ content, viewportInsets })`, mount its `element` inside the sheet content, and pass the controller as `body`. The sheet accounts for the current snap point and any `surfaceInsets`. Call `body.destroy()` when done.

[`createPortal(element, target)`](portal/examples/basic.js) takes a detached element and defaults to the current page. Pass a native node as `target` to choose a different host. The portal captures the host at creation. Use `mount()` and `unmount()` to attach and detach the same element. Call `destroy()` to detach it and retire the controller. The caller controls styles and calls `LynxRuntime.flushElementTree()` after batching changes.

Presence, Overlay, Popover and Tooltip mount locally by default. Set `portal: true` at creation to mount under the page or pass `portal: host` to keep a local theme outside a clipping container. Popover and Tooltip keep the trigger in place and position the panel in viewport coordinates. Call `remeasure()` when scrolling moves the trigger, as in [Popover with ScrollView](popover/examples/with-scroll-view.js).

Popover and Tooltip accept `placement` (for example, `'bottom-start'`) or separate `position` and `alignment` options. Call `update({ enableRTL: true })` to mirror horizontal alignment and offsets while open. CSS still controls text direction. Use `autoAdjust: 'size'` to constrain the bubble to the available space.

Swiper accepts `update({ RTL: true, spaceBetween: 16 })` without recreating its cards. The existing `rtl` option also works. An exact page landing reports a changed index once and skips the snap animation.

The build checks that each component runs independently of example modules and each component page uses its own factory.

## Runtime

The build embeds the published `@lynx-js/lynx-runtime` IIFE bundles into each LynXML page. The main thread uses `onRenderPage`, `onReload`, `onUpdateData`, and `onGlobalPropsChanged` to own page inputs. Return a controller with a `destroy` method from the example to release resources on reload and destruction. The background script uses `bindPage()` for page-scoped messages. Runtime handles page flushes. Native lists still require targeted commits with operation and cell IDs.

## Compose a page

Import the factories you need in your example. These imports are relative to [tooltip/examples/basic.js](tooltip/examples/basic.js).

```js
import { createButton } from '../../button/index.js'
import { createTooltip } from '../index.js'
```

The build bundles each page into a single inline `<script thread="main">` so it runs on hosts that lack support for external scripts. To assemble a page without a bundler, inline the contents of the needed `dist/<name>.js` files before the page code in that same script. They expose named factories on the main thread.

Call the factories inside `renderPage`. For example, the [Tooltip page](tooltip/examples/basic.js) passes the node returned by [createButton](button/index.js) as its trigger. The page supplies the content, styles and callbacks. The tooltip mounts itself on its parent and returns controls such as `show()`, `hide()` and `toggle()`. Call `destroy()` when removing an instance that owns timers or page listeners.

Use the public XElement tags in standalone pages. Set `config='{"syncXElementRegistry":true}'` on `<lynx>` to also use hosts that register legacy tag names. The example build enables this setting. Pass the actual scroll node as `viewport` when creating a lazy item inside an existing scroll view. Otherwise it looks for the nearest scroll view or list when the placeholder is attached.

126 pages run on the main thread alone. Ten pages also include a background script. The two LazyComponent pages, the two DeferredComponent pages and Swiper/Lazy use the background runtime for visibility checks and scheduling. When assembling these pages manually, include `dist/mount.background.js` once in the background script. A zero-frame delay mounts immediately.

The other five pages use KeyboardAwareRoot in Form, Input and InputOTP. The background runtime subscribes to the host's `keyboardstatuschanged` event through `GlobalEventEmitter` and forwards the keyboard height. Focus, measurement, scrolling and painting stay on the main thread. All ten pages need the host's `getJSContext` and `getCoreContext` event bridge.

The tests execute the generated pages in separate simulated main and background contexts. Check native rendering and gestures on a device as well.
