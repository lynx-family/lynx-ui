# @lynx-js/lynx-ui-composition

[简体中文](README_zh.md)

This private workspace pairs each lynx-ui component with a LynXML composition and a runnable example. Each directory contains a main-thread factory in `index.js` and a page in `example.js`. Pages reuse the styles and sample data from [apps/examples](../../apps/examples) where applicable.

## Run an example

From the repository root, after `pnpm install`, run the following commands.

```sh
pnpm turbo build --filter=@lynx-js/lynx-ui-composition
pnpm --filter @lynx-js/lynx-ui-composition test
adb reverse tcp:18771 tcp:18771
python3 -m http.server 18771 --bind 127.0.0.1 --directory packages/lynx-ui-composition/dist
```

Open `http://127.0.0.1:18771/tooltip.lynxml` in an Android host with LynXML support. Replace `tooltip` with any composition directory name. The generated pages target engine version 4.2 and require the native elements used by each example.

Compare each page with its corresponding `Basic` example. [ScrollCoordinator](scroll-coordinator/example.js) follows [ScrollCoordinator/List](../../apps/examples/ScrollCoordinator/List). [Overlay](overlay/example.js) and [Presence](presence/example.js) demonstrate the [Dialog/Basic](../../apps/examples/Dialog/Basic) interaction independently.

## Runtime

The build embeds the published `@lynx-js/lynx-runtime` IIFEs into each LynXML page. The main thread uses `onRenderPage`, `onReload`, `onUpdateData`, and `onGlobalPropsChanged` to own page inputs. Return a controller with a `destroy` method from the example to release resources on reload and destruction. The background script uses `bindPage()` for page-scoped messages. Runtime handles page flushes. Native lists still require targeted commits with operation and cell IDs.

## Compose a page

Import the factories you need in your example. These imports are relative to [tooltip/example.js](tooltip/example.js).

```js
import { createButton } from '../button/index.js'
import { createTooltip } from './index.js'
```

The build bundles each page into a single inline `<script thread="main">` so it runs on hosts that lack support for external scripts. To assemble a page without a bundler, inline the contents of the needed `dist/<name>.js` files before the page code in that same script. They expose named factories on the main thread.

Call the factories inside `renderPage`. For example, the [Tooltip page](tooltip/example.js) passes the node returned by [createButton](button/index.js) as its trigger. The page supplies the content, styles and callbacks. The tooltip mounts itself on its parent and returns controls such as `show()`, `hide()` and `toggle()`. Call `destroy()` when removing an instance that owns timers or page listeners.

LazyComponent and DeferredComponent also include an inline `<script thread="background">`. When assembling a page manually, include `dist/mount.background.js` once in the background script. LazyComponent sends measured rectangles to the background runtime for visibility checks. DeferredComponent waits for layout, then requests additional frame boundaries through the background runtime. A zero-frame delay mounts immediately. Node creation, input and painting stay on the main thread. These two pages require the host's `getJSContext` and `getCoreContext` event bridge.

The tests execute the generated pages in separate simulated main and background contexts. Check native rendering and gestures on a device as well.
