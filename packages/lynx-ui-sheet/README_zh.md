# @lynx-js/lynx-ui-sheet

一个适用于 ReactLynx 的方向性 Sheet 组件，支持底部面板、侧边抽屉、拖拽交互和吸附点基础能力。

## 安装

强烈建议通过主包 `@lynx-js/lynx-ui` 安装并使用该包：

```bash
# pnpm（推荐）
pnpm add @lynx-js/lynx-ui

# npm
npm install @lynx-js/lynx-ui

# yarn
yarn add @lynx-js/lynx-ui
```

_（如有需要，也可以通过 `pnpm add @lynx-js/lynx-ui-sheet` 单独安装该包）_

## 使用

[查看完整示例](https://github.com/lynx-family/lynx-ui/tree/main/apps/examples/Sheet)

## 组件结构

```tsx
<SheetRoot>
  <SheetView>
    <SheetBackdrop />
    <SheetContent>
      <SheetHandle />
    </SheetContent>
  </SheetView>
</SheetRoot>
```

- **`SheetRoot`**：根容器，负责管理显隐状态、弹出方向、逻辑 RTL 解析、吸附点与拖拽物理参数。
- **`SheetView`**：承载遮罩与面板的视口容器。
- **`SheetPositioner`**：可选的局部视口容器，可在 `SheetView` 内同时包裹背景遮罩和内容，也可与 `SheetBackdrop` 并列放置以约束面板视口。
- **`SheetBackdrop`**：面板背后的半透明遮罩层，支持点击关闭面板。
- **`SheetContent`**：承载业务内容的滑动面板主体。
- **`SheetNestedScrollContent`**：`SheetContent` 的嵌套滚动替代组件，用于协调面板拖拽与原生滚动。
- **`SheetScrollViewContent`**：使用原生滚动容器的底部面板，支持固定吸附点、单滚动正文和可选的固定顶部区域。
- **`SheetBody`**：可选的面板内安全区主体区域，在移动过程中保持在局部视口边距内并维持固定子节点层级。
- **`SheetFooter`**：可选的底部常驻操作区，自动测量高度并跟随底部面板移动。
- **`SheetHandle`**：可选的顶部拖拽手柄指示器。

## 关于 @lynx-js/lynx-ui

该包是 `@lynx-js/lynx-ui` 的一部分。`@lynx-js/lynx-ui` 是 Lynx 团队维护的无样式 UI 组件库，用于构建灵活、通用且高性能的 ReactLynx 组件。

## 许可证

[**lynx-ui**](https://github.com/lynx-family/lynx-ui) 基于 [**Apache License 2.0**](./LICENSE) 许可发布。
