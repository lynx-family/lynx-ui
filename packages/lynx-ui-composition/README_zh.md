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

大部分页面与同名组件的 `Basic` 示例对照。[ScrollCoordinator](scroll-coordinator/example.js) 对应 [ScrollCoordinator/List](../../apps/examples/ScrollCoordinator/List)。[Overlay](overlay/example.js) 和 [Presence](presence/example.js) 分别用 [Dialog/Basic](../../apps/examples/Dialog/Basic) 的交互展示各自的能力。

## 组合页面

在示例中按需导入组合函数。以下路径相对于 [tooltip/example.js](tooltip/example.js)。

```js
import { createButton } from '../button/index.js'
import { createTooltip } from './index.js'
```

构建时，每个页面的代码会打包到一个内联的 `<script thread="main">` 中，兼容不支持外链脚本的宿主。如果不使用打包工具，可以把所需的 `dist/<name>.js` 内容放在同一个主线程脚本的页面代码之前。每个文件都会在主线程上提供相应的具名函数。

在 `renderPage` 中调用组合函数。以 [Tooltip 示例](tooltip/example.js) 为例，页面把 [createButton](button/index.js) 返回的节点传给 Tooltip 作为锚点，并提供内容、样式和事件回调。Tooltip 自行挂载到父节点，返回 `show()`、`hide()` 和 `toggle()` 等操作。移除持有定时器或页面监听器的实例时，调用 `destroy()` 释放资源。

自动化测试通过模拟主线程 API 运行构建后的页面。原生渲染与手势交互还需在设备上验证。
