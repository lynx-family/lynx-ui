# @lynx-js/lynx-ui-composition

[English](README.md)

这个私有工作区为 lynx-ui 的每个组件提供 LynXML 组合函数和可运行的示例。每个组件目录中的 `index.js` 实现主线程上的组合函数，`examples/` 存放所有示例，默认页面为 `examples/basic.js`。示例尽量复用 [apps/examples](../../apps/examples) 中的样式和数据。

## 运行示例

在仓库根目录完成 `pnpm install` 后，运行以下命令。

```sh
pnpm turbo build --filter=@lynx-js/lynx-ui-composition
pnpm --filter @lynx-js/lynx-ui-composition test
adb reverse tcp:18771 tcp:18771
python3 -m http.server 18771 --bind 127.0.0.1 --directory packages/lynx-ui-composition/dist
```

在支持 LynXML 的 Android 宿主中打开 `http://127.0.0.1:18771/tooltip.lynxml`。把 `tooltip` 换成其他组件目录名即可切换示例。页面声明的引擎版本为 4.2，宿主还需支持示例用到的原生元素。

默认页面通常与同名组件的 `Basic` 示例对照。[ScrollCoordinator](scroll-coordinator/examples/basic.js) 对应 [ScrollCoordinator/List](../../apps/examples/ScrollCoordinator/List)。[Overlay](overlay/examples/basic.js) 和 [Presence](presence/examples/basic.js) 分别用 [Dialog/Basic](../../apps/examples/Dialog/Basic) 的交互展示各自的能力。

## 示例构建规则

28 个组件共生成 136 个页面，覆盖示例注册表中启用的 133 个入口，另加独立的 Overlay、Portal 和 Presence 示例。测试会将 JavaScript 入口文件与各组件示例配置中启用的页面逐项核对。

构建脚本只把各组件 `examples/` 目录第一层的 `.js` 文件作为页面入口。[Slider 基础示例](slider/examples/basic.js) 生成 `dist/slider.lynxml`，[PriceRange](slider/examples/price-range.js) 生成 `dist/slider-price-range.lynxml`。[公共示例 PreCommitHook](shared/examples/pre-commit-hook.js) 保留原有的 `dist/common-pre-commit-hook.lynxml` 路径。

单个组件的示例辅助文件放在该组件的 `examples/shared/` 下，例如 [Sheet 的 demo.js](sheet/examples/shared/demo.js)。跨组件复用的示例辅助文件放在[工作区根目录的 `examples/shared/`](examples/shared/)。这些文件不会单独生成页面。

页面直接调用组合函数，复用 `apps/examples` 的样式、数据和工具函数。构建时会拒绝 JSX、TSX 和 React 依赖。生成的 LynXML 内嵌页面脚本和样式，键盘避让和延迟挂载还会使用后台运行时。请在原生宿主中对照 ReactLynx 示例检查手势、动画和列表回收。

## 独立使用组件

`createScrollView` 和 `createFeedList` 的 `bounceableOptions` 接受布尔值或对象。设置 `enableBounces` 后，用 `upperBounceItem` 和 `lowerBounceItem` 传入两端的内容节点。通过 `startBounceTriggerDistance` 和 `endBounceTriggerDistance` 分别控制两端触发 `onScrollToBounces({ direction })` 的距离。挂载时用 `element`，需要直接操作原生滚动节点时用 `scrollElement`。可参考[原生回弹事件](scroll-view/examples/native-use-bounces.js)和[横向列表](feed-list/examples/shared/demo.js)。

[ScrollCoordinator](scroll-coordinator/examples/refresh-coordinator.js) 和 [FeedList](scroll-coordinator/examples/refresh-page.js) 支持 `refreshOptions`，提供 `startRefresh()` 和 `finishRefresh()`。开启下拉刷新时，刷新头优先于顶部回弹内容。[Sheet 嵌套滚动](sheet/examples/gesture-list.js)通过 `scroll` 接收列表或滚动控制器，控制器由创建方负责销毁。

用 `footer` 传入[固定底栏](sheet/examples/gesture-fixed-footer.js)，通过 `onFooterHeightChange` 为底栏预留空间。[安全区示例](sheet/examples/safe-area.js)用 `createSheetBody({ content, viewportInsets })` 创建内容区，将它的 `element` 放进面板，并把控制器作为 `body` 传给 Sheet。组件会根据面板位置和 `surfaceInsets` 计算需要避让的距离。用完后调用 `body.destroy()`。

[`createPortal(element, target)`](portal/examples/basic.js) 接收一个尚未挂载的节点，默认以当前页面为挂载目标，也可以通过 `target` 指定原生节点。目标在创建时确定。用 `mount()` 和 `unmount()` 反复挂载和移除同一个节点，用 `destroy()` 移除节点并销毁控制器。调用方负责设置样式，在批量修改后调用 `LynxRuntime.flushElementTree()` 提交。

Presence、Overlay、Popover 和 Tooltip 默认挂在原父节点下。创建时传入 `portal: true` 可挂到页面根节点，传入 `portal: host` 可选择裁剪区域外的主题容器。Popover 和 Tooltip 保留触发器的原始位置，按视口坐标定位弹层。滚动导致触发器移动时，调用 `remeasure()` 更新位置，见 [Popover 与 ScrollView 示例](popover/examples/with-scroll-view.js)。

Popover 和 Tooltip 支持 `placement`（如 `'bottom-start'`），也可以分别传 `position` 和 `alignment`。弹层打开时调用 `update({ enableRTL: true })`，水平对齐和偏移会随之反转。文字方向仍由 CSS 控制。用 `autoAdjust: 'size'` 可将弹层尺寸限制在可用空间内。

Swiper 支持用 `update({ RTL: true, spaceBetween: 16 })` 原地调整方向和间距，也兼容已有的 `rtl`。拖动恰好落在新页时只触发一次索引变更，跳过吸附动画。

构建时会检查组件是否独立于示例模块，以及每个组件的页面是否使用了该组件的组合函数。

## 运行时

构建时会把 `@lynx-js/lynx-runtime` 发布的 IIFE 内联到 LynXML。主线程用 `onRenderPage`、`onReload`、`onUpdateData` 和 `onGlobalPropsChanged` 接收页面事件。示例可以返回带 `destroy` 的控制器，在重新加载和销毁时释放资源。后台脚本使用 `bindPage()` 收发当前页面的消息。页面刷新由 runtime 处理，原生列表仍需携带操作与节点 ID 定向提交。

## 组合页面

在示例中按需导入组合函数。以下路径相对于 [tooltip/examples/basic.js](tooltip/examples/basic.js)。

```js
import { createButton } from '../../button/index.js'
import { createTooltip } from '../index.js'
```

构建时，每个页面的代码会打包到一个内联的 `<script thread="main">` 中，兼容不支持外链脚本的宿主。如果不使用打包工具，可以把所需的 `dist/<name>.js` 内容放在同一个主线程脚本的页面代码之前。每个文件都会在主线程上提供相应的具名函数。

在 `renderPage` 中调用组合函数。以 [Tooltip 示例](tooltip/examples/basic.js) 为例，页面把 [createButton](button/index.js) 返回的节点传给 Tooltip 作为锚点，并提供内容、样式和事件回调。Tooltip 自行挂载到父节点，返回 `show()`、`hide()` 和 `toggle()` 等操作。移除持有定时器或页面监听器的实例时，调用 `destroy()` 释放资源。

独立页面使用开源 XElement 标签。在 `<lynx>` 上设置 `config='{"syncXElementRegistry":true}'` 可兼容注册旧标签的宿主。示例构建已启用该设置。在现有滚动容器中创建延迟挂载项时，建议用 `viewport` 传入实际滚动节点。省略时，组件在占位节点挂载后查找最近的滚动视图或列表。

126 个页面只运行主线程脚本。另有 10 个页面包含后台脚本。LazyComponent 和 DeferredComponent 各两个页面，加上 Swiper/Lazy，共 5 个页面使用后台线程判断可见性或调度挂载。自行组装这些页面时，在后台脚本中引入一次 `dist/mount.background.js`。延迟为零时直接挂载。

其余 5 个页面使用 Form、Input 和 InputOTP 的 KeyboardAwareRoot。后台线程通过 `GlobalEventEmitter` 订阅宿主的 `keyboardstatuschanged` 事件并转发键盘高度。焦点管理、测量、滚动和绘制在主线程完成。这 10 个页面均需要宿主提供 `getJSContext` 和 `getCoreContext` 事件通路。

自动化测试在两个独立的模拟线程上下文中运行构建后的页面。原生渲染与手势交互还需在设备上验证。
