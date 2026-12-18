# @lynx-js/lynx-ui-composition

[English](README.md)

这个私有工作区为 lynx-ui 的每个组件提供一个 LynXML 组合函数和一个可运行的示例。每个目录中的 `index.js` 实现主线程上的组合函数，`example.js` 负责搭建示例页面。示例尽量复用 [apps/examples](../../apps/examples) 中的样式和数据。

## 运行示例

在仓库根目录完成 `pnpm install` 后，运行以下命令。

```sh
pnpm turbo build --filter=@lynx-js/lynx-ui-composition
pnpm --filter @lynx-js/lynx-ui-composition test
adb reverse tcp:18771 tcp:18771
python3 -m http.server 18771 --bind 127.0.0.1 --directory packages/lynx-ui-composition/dist
```

在支持 LynXML 的 Android 宿主中打开 `http://127.0.0.1:18771/tooltip.lynxml`。把 `tooltip` 换成其他组件目录名即可切换示例。页面声明的引擎版本为 4.2，宿主还需支持示例用到的原生元素。

默认页面通常与同名组件的 `Basic` 示例对照。[ScrollCoordinator](scroll-coordinator/example.js) 对应 [ScrollCoordinator/List](../../apps/examples/ScrollCoordinator/List)。[Overlay](overlay/example.js) 和 [Presence](presence/example.js) 分别用 [Dialog/Basic](../../apps/examples/Dialog/Basic) 的交互展示各自的能力。

## 更多示例

27 个组件共生成 135 个页面，覆盖示例注册表中启用的 133 个入口，另加独立的 Overlay 和 Presence 示例。测试会将清单与每个示例配置中启用的入口逐项核对。

每个组件用目录内的 `examples.json` 列出附加示例，用 `examples.js` 绑定对应的组件。例如 [Slider](slider/examples.json) 会为 [PriceRange](../../apps/examples/Slider/PriceRange) 生成 `dist/slider-price-range.lynxml`。通用的 PreCommitHook 示例放在 `shared` 下。

示例构建复用原有 TSX、事件处理函数、数据和样式，编译时绑定本地组合函数。`shared/fixtures` 只在示例中用到，负责在主线程执行这些页面用到的 JSX 和 Hook 操作。线程辅助函数在当前线程调用回调。这个适配层没有完整的 React 协调机制，也不模拟 ReactLynx 的 hydrate。独立导出的组合函数不依赖该适配层。虚拟机测试验证加载和生命周期，键盘、嵌套手势、弹簧动画和列表回收等行为仍需在原生宿主中对照验证。

## 运行时

构建时会把 `@lynx-js/lynx-runtime` 发布的 IIFE 内联到 LynXML。主线程用 `onRenderPage`、`onReload`、`onUpdateData` 和 `onGlobalPropsChanged` 接收页面事件。示例可以返回带 `destroy` 的控制器，在重新加载和销毁时释放资源。后台脚本使用 `bindPage()` 收发当前页面的消息。页面刷新由 runtime 处理，原生列表仍需携带操作与节点 ID 定向提交。

## 组合页面

在示例中按需导入组合函数。以下路径相对于 [tooltip/example.js](tooltip/example.js)。

```js
import { createButton } from '../button/index.js'
import { createTooltip } from './index.js'
```

构建时，每个页面的代码会打包到一个内联的 `<script thread="main">` 中，兼容不支持外链脚本的宿主。如果不使用打包工具，可以把所需的 `dist/<name>.js` 内容放在同一个主线程脚本的页面代码之前。每个文件都会在主线程上提供相应的具名函数。

在 `renderPage` 中调用组合函数。以 [Tooltip 示例](tooltip/example.js) 为例，页面把 [createButton](button/index.js) 返回的节点传给 Tooltip 作为锚点，并提供内容、样式和事件回调。Tooltip 自行挂载到父节点，返回 `show()`、`hide()` 和 `toggle()` 等操作。移除持有定时器或页面监听器的实例时，调用 `destroy()` 释放资源。

独立页面使用开源 XElement 标签。在 `<lynx>` 上设置 `config='{"syncXElementRegistry":true}'` 可兼容注册旧标签的宿主。示例构建已启用该设置。在现有滚动容器中创建延迟挂载项时，建议用 `viewport` 传入实际滚动节点。省略时，组件在占位节点挂载后查找最近的滚动视图或列表。

125 个页面只运行主线程脚本。另有 10 个页面包含后台脚本。LazyComponent 和 DeferredComponent 各两个页面，加上 Swiper/Lazy，共 5 个页面使用后台线程判断可见性或调度挂载。自行组装这些页面时，在后台脚本中引入一次 `dist/mount.background.js`。延迟为零时直接挂载。

其余 5 个页面使用 Form、Input 和 InputOTP 的 KeyboardAwareRoot。后台线程通过 `GlobalEventEmitter` 订阅宿主的 `keyboardstatuschanged` 事件并转发键盘高度。焦点管理、测量、滚动和绘制在主线程完成。这 10 个页面均需要宿主提供 `getJSContext` 和 `getCoreContext` 事件通路。

自动化测试在两个独立的模拟线程上下文中运行构建后的页面。原生渲染与手势交互还需在设备上验证。
