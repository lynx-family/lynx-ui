// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import type { MainThreadRef, ReactNode } from '@lynx-js/react'

import type {
  GestureKind,
  NativeGesture,
  PanGestureConfig,
} from '@lynx-js/gesture-runtime'
import type { ComponentBasicProps } from '@lynx-js/lynx-ui-common'
import type { OverlayViewProps } from '@lynx-js/lynx-ui-overlay'
import type { ViewProps } from '@lynx-js/types'

export type SheetSide = 'top' | 'bottom' | 'left' | 'right' | 'start' | 'end'

/**
 * Optional local viewport inside SheetView. Wrap the backdrop and content
 * together for a localized backdrop, or place SheetBackdrop as a sibling inside
 * SheetView for a full-screen backdrop with a constrained sheet viewport (such as
 * asymmetric safe areas).
 * Pass `insets` (`top`, `right`, `bottom`, `left`, plus `enableRTL`-aware `start`
 * and `end`) to inset the viewport from SheetView edges while subtracting from
 * fallback viewport bounds on Frame 0, or pass explicit positive `width` and
 * `height` in logical pixels for fixed-size sub-panes. Omitted axes auto-measure
 * the positioner's own bounds on layout. `style` and `className` style the
 * positioner element without entering snap or surface math.
 * Updating `insets` or dimensions preserves the selected snap and active gestures.
 * @zh SheetView 内可选的局部视口。可同时包裹背景遮罩与内容实现局部遮罩，
 * 也可与 SheetBackdrop 在 SheetView 内并列放置，保留全屏遮罩并将面板视口约束在安全区域内。
 * 传入 `insets`（支持物理四边与跟随 `enableRTL` 的 `start`/`end`）可按逻辑像素从容器边缘内缩视口，并在首帧同步从回退视口尺寸中扣除；对于固定尺寸子区域，也可直接传入正逻辑像素 `width` 和 `height`。未显式约束的轴会在布局时自动测量容器尺寸。`style` 与 `className` 仅用于样式控制，不参与吸附与表面计算。更新 `insets` 或宽高会保留吸附索引和正在进行的手势。
 */
export interface SheetPositionerProps extends ComponentBasicProps {
  /**
   * Edge offsets inside SheetView in logical pixels (`top`, `right`, `bottom`, `left`,
   * plus logical `start` / `end` resolved against `SheetRoot`'s `enableRTL`).
   * Positions the viewport edges and subtracts from fallback screen bounds on Frame 0.
   * @zh SheetView 内的局部视口边缘内缩偏移（逻辑像素），支持物理四边及跟随 `SheetRoot` `enableRTL` 解析的 `start` / `end`。用于定位视口边缘并在首帧从回退屏幕尺寸中扣除。
   */
  insets?: SheetViewportInsets
  /** Local viewport width in positive logical pixels (for fixed-size sub-panes). Overrides screenWidth and `insets` width subtraction; auto-measured when omitted. @zh 局部视口宽度，正逻辑像素（适用于固定尺寸子区域）；优先于 screenWidth 与 `insets` 水平扣减，省略时自动测量。 */
  width?: number
  /** Local viewport height in positive logical pixels (for fixed-size sub-panes). Overrides screenHeight and `insets` height subtraction; auto-measured when omitted. @zh 局部视口高度，正逻辑像素（适用于固定尺寸子区域）；优先于 screenHeight 与 `insets` 垂直扣减，省略时自动测量。 */
  height?: number
  /**
   * Called whenever resolved local viewport dimensions become available or change.
   * Fires for both explicit `width`/`height` props and auto-measured bounds.
   * @zh 当局部视口尺寸首次可用或发生变化时触发，同时覆盖显式传入宽高和自动测量场景。
   */
  onSizeChange?: (size: SheetViewportSize) => void
  children?: ReactNode
  /**
   * Native properties for the positioner view. Dimensions, clipping, and
   * `insets` edge offsets are owned by SheetPositioner; use `insets` or `style` for placement.
   * @zh 定位容器的原生属性。宽高、裁剪与 `insets` 边距由 SheetPositioner 管理，请使用 `insets` 或 `style` 设置位置。
   */
  positionerProps?: ViewProps
}

export interface SheetRootRef {
  /**
   * @docTypeFallback (index: number, opts?: {animate?: boolean, snapAnimation?: SheetTransition}) => void
   */
  snapTo: (
    index: number,
    opts?: { animate?: boolean, snapAnimation?: SheetTransition },
  ) => void
  /**
   * @docTypeFallback (opts?: {animate?: boolean, snapAnimation?: SheetTransition}) => void
   */
  expand: (
    opts?: { animate?: boolean, snapAnimation?: SheetTransition },
  ) => void
  /**
   * @docTypeFallback (opts?: {animate?: boolean, snapAnimation?: SheetTransition}) => void
   */
  collapse: (
    opts?: { animate?: boolean, snapAnimation?: SheetTransition },
  ) => void
  /**
   * @docTypeFallback (opts?: {animate?: boolean, snapAnimation?: SheetTransition}) => void
   */
  close: (
    opts?: { animate?: boolean, snapAnimation?: SheetTransition },
  ) => void
  /**
   * @docTypeFallback (opts?: {animate?: boolean, snapAnimation?: SheetTransition}) => void
   */
  open: (
    opts?: { animate?: boolean, snapAnimation?: SheetTransition },
  ) => void
}

/**
 * The backdrop mask of the Sheet.
 * @zh Sheet 的背景遮罩。
 */
export interface SheetBackdropProps extends ComponentBasicProps {
  /**
   * children
   * @zh 子元素
   * @Android
   * @iOS
   * @Harmony
   */
  children?: ReactNode
  /**
   * Triggered when the backdrop is clicked.
   * @zh 点击背景时触发。
   * @Android
   * @iOS
   * @Harmony
   */
  onClick?: () => void
  /**
   * Whether to close the Sheet when the overlay is clicked.
   * @zh 点击遮罩时是否关闭 Sheet。
   * @defaultValue true
   * @Android
   * @iOS
   * @Harmony
   */
  clickToClose?: boolean
}

export interface SheetTransitionSpring {
  type: 'spring'
  stiffness?: number
  damping?: number
  mass?: number
}

export interface SheetTransitionTween {
  type: 'tween'
  duration?: number
  ease?: (t: number) => number
}

export type SheetTransition = SheetTransitionSpring | SheetTransitionTween

/**
 * Viewport edge safe-area insets for `SheetPositioner` and `SheetBody`, supporting physical edges
 * (`top`, `right`, `bottom`, `left`) and logical horizontal edges (`start`, `end`)
 * resolved against `enableRTL`.
 * @zh `SheetPositioner` 与 `SheetBody` 的视口安全区边距，支持物理四边（`top`、`right`、`bottom`、`left`）以及跟随 `enableRTL` 解析的逻辑水平边（`start`、`end`）。
 */
export interface SheetViewportInsets {
  top?: number
  right?: number
  bottom?: number
  left?: number
  start?: number
  end?: number
}

/**
 * Panel width, maximum width, or fit bound inside the local viewport, expressed
 * in logical pixels, a `'px'` string, or a percentage string of the local viewport.
 * @docTypeFallback number | `${number}%` | `${number}px`
 * @zh 局部视口内的面板宽度、最大宽度或 fit 尺寸约束，支持逻辑像素数值、`'px'` 字符串或相对局部视口尺寸的百分比字符串。
 */
export type SheetSurfaceSize = number | `${number}%` | `${number}px`

/**
 * Horizontal alignment of the sheet surface within the available corridor left
 * by `insets`. `'start'` and `'end'` respect `enableRTL`. Defaults to `'center'`.
 * @zh 面板在 `insets` 预留可用空间内的水平对齐方式；`'start'` 与 `'end'` 会跟随 `enableRTL`，默认为 `'center'`。
 */
export type SheetSurfaceAlign = 'start' | 'center' | 'end'

/**
 * Surface frame constraint box inside the local viewport.
 * `insets` define minimum edge margins, `width`/`maxWidth` are clamped to the
 * available horizontal corridor (`screenWidth - left - right`), and `align`
 * distributes remaining horizontal slack. When passed to `setFrame`, omitted or
 * `undefined` fields reset to their defaults.
 * @zh 局部视口内的面板约束框。`insets` 定义最小边距，`width`/`maxWidth` 会被钳制在可用水平宽度
 * （`screenWidth - left - right`）内，`align` 决定剩余水平空间的分配。调用 `setFrame` 时为全量替换，省略或 `undefined` 的字段恢复默认值。
 */
export interface SheetSurfaceFrame {
  insets?: {
    right?: number
    bottom?: number
    left?: number
  }
  width?: SheetSurfaceSize
  maxWidth?: SheetSurfaceSize
  align?: SheetSurfaceAlign
}

/**
 * Current local viewport dimensions (from `SheetPositioner` when mounted, or
 * fallback `screenWidth`/`screenHeight`) in logical pixels.
 * @zh 当前局部视口尺寸（挂载了 `SheetPositioner` 时为其尺寸，否则为 `screenWidth`/`screenHeight`），单位为逻辑像素。
 */
export interface SheetViewportSize {
  width: number
  height: number
}

/**
 * Presence lifecycle states emitted on the main thread while opening or closing the Sheet.
 * @zh Sheet 打开或关闭过程中在主线程派发的生命周期状态。
 */
export type SheetPresenceState = 'entering' | 'entered' | 'exiting' | 'exited'

/**
 * Main-axis bounds for a bounded `'fit'` snap point inside `snapPoints`,
 * applied to the total `'fit'` panel size (including bottom safe-area reserve
 * and `SheetFooter` height). Values accept logical pixels, `'px'` strings, or
 * local-viewport percentages.
 * @zh 有界 `'fit'` 吸附点的主轴尺寸上下限（作用于包含底部安全区预留与 `SheetFooter` 的整体面板高度/宽度），支持逻辑像素数值、`'px'` 字符串或基于局部视口主轴尺寸的百分比字符串。
 */
export interface SheetFitBounds {
  /**
   * Minimum total panel size along the main axis in logical pixels, `'px'` string, or viewport percentage.
   * @zh 主轴方向的整体面板最小尺寸，支持逻辑像素数值、`'px'` 字符串或局部视口百分比字符串。
   */
  min?: SheetSurfaceSize
  /**
   * Maximum total panel size along the main axis in logical pixels, `'px'` string, or viewport percentage.
   * @zh 主轴方向的整体面板最大尺寸，支持逻辑像素数值、`'px'` 字符串或局部视口百分比字符串。
   */
  max?: SheetSurfaceSize
}

/**
 * Bounded `'fit'` snap point entry for `snapPoints`. Passing `{ fit: {} }` is
 * equivalent to `'fit'`.
 * @zh `snapPoints` 中带上下限约束的 `'fit'` 吸附点配置；传入 `{ fit: {} }` 等同于 `'fit'`。
 */
export interface SheetFitSnapPoint {
  /**
   * Minimum and maximum bounds for this `'fit'` snap point.
   * @zh 该 `'fit'` 吸附点的最小/最大尺寸约束。
   */
  fit: SheetFitBounds
}

/**
 * A snap point entry accepted by `SheetRoot.snapPoints`.
 * Accepts logical pixel numbers, `'%'` / `'px'` strings, `'fit'`, or `{ fit: { min?, max? } }`.
 * @docTypeFallback number | 'fit' | `${number}%` | `${number}px` | (string & {}) | SheetFitSnapPoint
 * @zh `SheetRoot.snapPoints` 支持的吸附点项：像素数值、百分比/`px` 字符串、`'fit'` 或 `{ fit: { min?, max? } }`。
 */
export type SheetSnapPoint =
  | number
  | 'fit'
  | `${number}%`
  | `${number}px`
  | (string & {})
  | SheetFitSnapPoint

/**
 * Exposed corner radii in logical pixels for a Sheet surface.
 * Pass a single number to apply the same radius to all four corners, or an
 * object to specify corners individually. Omitted (`undefined` or `null`)
 * corners restore CSS / `style` corner radii (clipped bottom corners default to square).
 * @zh Sheet 表面的可见圆角半径（逻辑像素）。传入单个数字会同时设置四角；传入对象可按角设置，省略（`undefined` 或 `null`）的角恢复 CSS / `style` 圆角（被裁剪的底角默认为直角）。
 */
export type SheetCornerRadius =
  | number
  | {
    topLeft?: number | null
    topRight?: number | null
    bottomRight?: number | null
    bottomLeft?: number | null
  }

/**
 * Main-thread controller for updating the Sheet surface's constraint frame and corner shape.
 * Drives surface bounds, clipping, and SheetBody safe-area clamping atomically on the main thread.
 * @zh 用于在主线程更新 Sheet 表面约束框与圆角形态的控制器，原子化同步表面边界、裁剪与 SheetBody 安全区避让。
 */
export interface SheetSurfaceController {
  /**
   * Replace the panel surface constraint frame inside the local viewport in logical pixels.
   * Any omitted or `undefined` field resets to its default (0 insets, full available width,
   * no max-width cap, `'center'` alignment). Pass `{ animating: true }` on intermediate animation
   * frames to defer committing viewport layout bounds until the final update (when `animating`
   * is omitted or `false`).
   * @zh 全量替换局部视口内的面板约束框（逻辑像素）。省略或为 `undefined` 的字段将恢复默认值
   * （零边距、占满可用宽度、无最大宽度限制、居中对齐）。动画中间帧可传入 `{ animating: true }`，
   * 将视口布局边界推迟到最终更新（省略或传 `false`）时统一提交。
   */
  setFrame: (
    frame: SheetSurfaceFrame,
    options?: { animating?: boolean },
  ) => void
  /**
   * Replace exposed corner radii in logical pixels. Passing a number sets all four corners;
   * passing an object sets the specified corners and restores CSS / `style` radii on any
   * omitted (`undefined` or `null`) corner. Passing `undefined` restores CSS / `style` radii
   * on all four corners.
   * @zh 全量替换可见圆角半径（逻辑像素）。传入数字会设置四个角；传入对象会设置指定的角并将省略（`undefined` 或 `null`）的角恢复为 CSS / `style` 圆角；传入 `undefined` 将恢复四角的 CSS / `style` 圆角。
   */
  setCornerRadius: (radius: SheetCornerRadius | undefined) => void
  /**
   * Read the current local viewport dimensions (`{ width, height }`) on the main thread.
   * @zh 在主线程读取当前局部视口尺寸（`{ width, height }`）。
   */
  getViewportSize: () => SheetViewportSize
}

/**
 * Options passed to `useSheetSurface` to configure base surface geometry and corner radii.
 * @zh 传给 `useSheetSurface` 的基础面板约束框与圆角配置。
 */
export interface SheetSurfaceOptions {
  /**
   * Base panel constraint frame inside the local viewport (for example,
   * `{ insets: { left: 16, right: 16, bottom: 8 }, maxWidth: 664 }`).
   * Seeded on Frame 0, reset on each open, and updated reactively whenever its
   * resolved values change while open. Imperative `controllerRef.current?.setFrame(...)`
   * calls override it on the main thread until the next open or base value change.
   * @zh 局部视口内的基础面板约束框（例如 `{ insets: { left: 16, right: 16, bottom: 8 }, maxWidth: 664 }`）。在首帧渲染、每次打开以及基础配置值变化时应用；主线程 `controllerRef.current?.setFrame(...)` 可实时覆盖，直至下次打开或基础配置变更。
   */
  frame?: SheetSurfaceFrame
  /**
   * Base exposed corner radii in logical pixels.
   * Seeded on Frame 0, reset on each open, and updated reactively whenever its
   * resolved values change while open. Imperative `controllerRef.current?.setCornerRadius(...)`
   * calls override it on the main thread until the next open or base value change.
   * @zh 面板可见圆角的基础半径（逻辑像素）。在首帧渲染、每次打开以及基础配置值变化时应用；主线程 `controllerRef.current?.setCornerRadius(...)` 可实时覆盖，直至下次打开或基础配置变更。
   */
  cornerRadius?: SheetCornerRadius
}

/**
 * Opt-in surface handle returned by `useSheetSurface` and passed to `SheetContent`
 * or `SheetNestedScrollContent` via `surface`.
 * @zh `useSheetSurface` 返回的可选表面句柄，通过 `surface` 属性传给 `SheetContent` 或 `SheetNestedScrollContent`。
 */
export interface SheetSurfaceHandle {
  /**
   * Main-thread ref receiving the `SheetSurfaceController` while mounted.
   * Drive per-frame animations on the main thread via `setFrame`, `setCornerRadius`,
   * and `getViewportSize`.
   * @zh 挂载期间接收 `SheetSurfaceController` 的主线程引用，可在主线程通过 `setFrame`、`setCornerRadius` 和 `getViewportSize` 逐帧驱动动画。
   */
  controllerRef: MainThreadRef<SheetSurfaceController | null>
}

/**
 * The main content of the Sheet.
 * @zh Sheet 的主要内容。
 */
export interface SheetContentProps extends ComponentBasicProps {
  /**
   * Optional surface handle created by `useSheetSurface({ frame, cornerRadius })`
   * for floating constraints, dynamic corner radii, and main-thread
   * `SheetSurfaceController` updates. Omit `surface` for a standard attached panel
   * with zero surface-frame bundle overhead.
   * @Android
   * @iOS
   * @Harmony
   * @zh 由 `useSheetSurface({ frame, cornerRadius })` 创建的可选表面句柄，用于悬浮边距约束、动态圆角及主线程 `SheetSurfaceController` 控制。省略时使用默认贴边面板并完全按需裁剪相关包体积。
   */
  surface?: SheetSurfaceHandle
  /**
   * The transition configuration for the Sheet snap animation.
   * @zh Sheet 动画的过渡配置。
   */
  snapAnimation?: SheetTransition
  /**
   * The enter animation configuration.
   * @zh Sheet 进入动画配置。
   */
  enterAnimation?: SheetTransition
  /**
   * The exit animation configuration.
   * @zh Sheet 退出动画配置。
   */
  exitAnimation?: SheetTransition
  /**
   * CSS class name for the inner layer.
   * Use this for content layout and sizing styles. In horizontal drawer mode,
   * the drawer width should be set here so `'fit'` can resolve from the
   * measured drawer width.
   * @zh 内层容器的 CSS 类名。
   * 用于设置内容区域的布局和尺寸样式。
   * 在水平抽屉模式下，应在这里设置抽屉宽度，这样 `'fit'` 才能根据测量得到的抽屉宽度完成解析。
   * @Android
   * @iOS
   * @Harmony
   */
  innerClassName?: string
  /**
   * Inline styles for the inner layer.
   * Use this for content layout and sizing styles. Visual styles can also be
   * applied here for a separately styled inner panel. The outer `style` prop
   * styles the painted surface; Sheet owns its coverage height and movement.
   * For narrower floating panels where taps outside should reach the backdrop
   * on LynxSDK 3.2+, prefer `useSheetSurface({ frame })` rather than leaving
   * the outer surface full-width (narrow `innerStyle` passthrough requires
   * CSS `pointer-events` in LynxSDK 3.5 or newer).
   * In horizontal drawer mode, set drawer width here so `'fit'` can resolve
   * from the measured drawer width.
   * @zh 内层容器的内联样式。
   * 用于设置内容区域的布局和尺寸样式。
   * 内层面板与外层宽度不同时，也可以在此设置背景和圆角。主 `style` 属性作用于背景面板，Sheet 管理覆盖高度和位移。
   * 在水平抽屉模式下，应在这里设置抽屉宽度，这样 `'fit'` 才能根据测量得到的抽屉宽度完成解析。
   * @Android
   * @iOS
   * @Harmony
   */
  innerStyle?: ComponentBasicProps['style']
  /**
   * Native view properties for the outer painted surface. Sheet owns its ref,
   * layout measurement, gesture handlers, class name, and style; use `className`
   * and `style` for styling.
   * @zh 外层表面面板的原生 view 属性。Sheet 管理引用、布局测量、手势、类名和样式；
   * 请使用 `className` 和 `style` 设置样式。
   * @Android
   * @iOS
   * @Harmony
   */
  surfaceViewProps?: ViewProps
  /**
   * Native view properties for the inner panel. Sheet owns its ref, layout
   * measurement, gesture handlers, class name, and style; use `innerClassName`
   * and `innerStyle` for styling.
   * @zh 内层面板的原生 view 属性。Sheet 管理引用、布局测量、手势、类名和样式；
   * 请使用 `innerClassName` 和 `innerStyle` 设置样式。
   * @Android
   * @iOS
   * @Harmony
   */
  innerViewProps?: ViewProps
  /**
   * children
   * @zh 子元素
   * @Android
   * @iOS
   * @Harmony
   */
  children?: ReactNode
}

/**
 * A bottom Sheet content part driven by a single native scroll-view.
 * Select this backend by rendering it in place of SheetContent inside SheetView.
 * Keep the same content part for the lifetime of a SheetRoot.
 * Visibility, ref commands, and lifecycle callbacks live on SheetRoot.
 * Use a native Lynx runtime with scroll-view item snapping. This backend has been
 * verified on iOS.
 *
 * Set explicit, increasing pixel or percentage snapPoints on SheetRoot. Stops
 * must be more than two logical pixels apart and fit inside the viewport.
 * The backend uses native release and dismissal physics. Custom gesture
 * settings, content-fit stops, custom transitions and SheetBody or SheetFooter
 * composition require another content part. The animate flag on SheetRoot ref
 * commands is supported. Custom snapAnimation values are ignored.
 *
 * The panel and its children share one native scroll offset. A drag on the
 * header can scroll the body toward its start before collapsing the panel.
 * @zh 由单个原生 scroll-view 驱动的底部面板内容组件。用于支持 scroll-view 吸附的 Lynx 运行时，目前已在 iOS 验证。
 */
export interface SheetScrollViewContentProps extends ComponentBasicProps {
  /**
   * Optional region pinned at the top when the fully expanded panel scrolls.
   * Use a full-width background on the header to cover the scrolling body.
   * A SheetHandle in this slot has the same native drag behavior as the body.
   * @zh 可选的顶部固定区域。面板完全展开后，滚动正文时该区域保持在顶部。
   */
  header?: ReactNode
  /**
   * Content laid out directly in the native scroller. Render rows or other
   * regular views here. To coordinate an independent list or scroll-view, use
   * SheetNestedScrollContent.
   * @zh 原生滚动容器内的正文内容。需要协调独立列表或滚动容器时，请使用 SheetNestedScrollContent。
   */
  children?: ReactNode
}

export type SheetGestureConfig = Pick<
  PanGestureConfig,
  'enabled' | 'minDistance'
>

/**
 * An optional action region pinned to the visible bottom sheet boundary.
 * Place one SheetFooter directly inside SheetContent or SheetNestedScrollContent,
 * outside any scrolling node. Supports side="bottom" only. Its intrinsic height
 * contributes to 'fit' snap points; numeric and percentage snaps stay unchanged.
 * Do not include the footer height again in the body's intrinsic 'fit' height.
 * Position, transform, and transition are managed by the Sheet.
 */
export interface SheetFooterProps extends ComponentBasicProps {
  /** Footer content. */
  children?: ReactNode
  /**
   * Reports the measured height on layout changes and zero on unmount, not animation frames.
   * Use it to reserve bottom padding in a custom scroll container. SheetFooter
   * does not modify scroll padding or automatically handle keyboard/safe-area insets.
   */
  onHeightChange?: (height: number) => void
}

export interface SheetGestureRelations {
  simultaneousWith?: GestureKind[]
  /**
   * Gestures that take priority over the Sheet pan. To isolate a same-axis
   * native scroll region, bind its own NativeGesture and enable native
   * consumption with manager.consumeGesture(true) in its onBegin callback.
   */
  waitFor?: GestureKind[]
  continueWith?: GestureKind[]
}

/**
 * Controls how nested scrolling inside `SheetNestedScrollContent` hands off
 * gesture ownership to the Sheet:
 * - `true` (default): Bidirectional continuous handoff — expanding drags expand the
 *   Sheet to its maximum snap before content scrolls, and collapsing drags scroll
 *   content back to the collapse boundary before continuously collapsing or closing in one swipe.
 * - `'expand-only'`: Expanding drags hand off to expand the Sheet to its maximum snap,
 *   while collapsing drags inside the scroll area stay with content instead of
 *   collapsing or closing the Sheet (non-scroll areas such as `SheetHandle` still close).
 * - `'edge-collapse'`: Expanding drags hand off continuously, while collapsing drags
 *   stop at the collapse boundary if the touch scrolled away from it first (requiring
 *   a fresh drag from that edge to collapse or close).
 * - `false`: Disable scroll-container handoff in both directions while keeping
 *   non-scroll areas of the surface draggable.
 * @zh 控制 `SheetNestedScrollContent` 内嵌滚动区域与 Sheet 之间的手势交接策略：
 * - `true`（默认）：双向连续交接——展开方向先将 Sheet 拉至最大吸附点再滚动内容；
 *   收起方向先滚动内容到收起边界，再在同一手势内连续收起或关闭。
 * - `'expand-only'`：展开方向可将 Sheet 交接拉大到最大吸附点，但收起/关闭方向的滑动保留在滚动内容内，
 *   不交接给 Sheet（`SheetHandle` 等非滚动区域仍可正常收起和关闭）。
 * - `'edge-collapse'`：展开方向连续交接；若当前触摸曾离开过收起边界，则在回到边界时停住，
 *   不再于同一次滑动中继续收起或关闭（需抬手后从该边界重新拉动）。
 * - `false`：双向禁用滚动容器向 Sheet 的手势交接，同时保持非滚动表面区域可拖拽。
 */
export type SheetScrollHandoff = boolean | 'expand-only' | 'edge-collapse'

export interface SheetNestedScrollRenderProps {
  /**
   * The coordinated native gesture to bind to the outermost main-axis scrolling
   * node. This is the same object returned by useSheetScrollGesture().
   */
  scrollGesture: NativeGesture
}

/**
 * A SheetContent replacement that coordinates sheet dragging and native scrolling;
 * all other parts are reused.
 * Requires enableNewGesture: true and LynxSDK 3.2 or newer.
 */
export interface SheetNestedScrollContentProps
  extends Omit<SheetContentProps, 'children'>
{
  /**
   * Regular content or a render function receiving the coordinated scroll
   * gesture. Deep descendants can access the same gesture with
   * useSheetScrollGesture().
   */
  children?: ReactNode | ((props: SheetNestedScrollRenderProps) => ReactNode)
  /** Native pan recognition thresholds. */
  gestureConfig?: SheetGestureConfig
  /** Relationships between the Sheet pan and external gestures. */
  gestureRelations?: SheetGestureRelations
  /**
   * Controls how nested scrolling hands off gesture ownership to the Sheet.
   * @defaultValue true
   */
  scrollHandoff?: SheetScrollHandoff
}

/**
 * A body region that stays inside the local Sheet viewport safe-area boundaries
 * as the panel moves, while keeping a constant view hierarchy so children never remount.
 * @zh 在面板移动过程中保持在局部视口安全区边界内的内容区域，并保持固定节点层级以避免子组件重挂载。
 */
export interface SheetBodyProps extends ComponentBasicProps {
  /**
   * Body content.
   * @zh 主体内容。
   */
  children?: ReactNode
  /**
   * Minimum distance from each supplied edge of the local viewport in logical pixels
   * (`top`, `right`, `bottom`, `left`, plus logical `start`/`end` resolved with `enableRTL`).
   * Place `SheetBody` inside `SheetContent` or `SheetNestedScrollContent` alongside any
   * `SheetHandle` that should continue moving with the panel. Multiple `SheetBody` regions
   * can be mounted independently. Clamping uses hardware `overflow: hidden` + `transform`
   * with zero layout writes during steady drags across all four sides (including `'fit'`).
   * @zh 距离局部视口各边的最小安全边距（逻辑像素，支持 `top`、`right`、`bottom`、`left` 及跟随 `enableRTL` 的 `start`、`end`）。可将 `SheetBody` 与跟随面板移动的 `SheetHandle` 并列放入 `SheetContent` 或 `SheetNestedScrollContent`，支持挂载多个独立的 `SheetBody`。拖拽期间通过 `overflow: hidden` 与 `transform` 裁剪，零布局重排。
   */
  viewportInsets?: SheetViewportInsets
  /**
   * Native view properties applied to the inner content node alongside `className` and `style`.
   * @zh 作用于内层内容容器（与 `className` 和 `style` 同一节点）的原生 view 属性。
   * @Android
   * @iOS
   * @Harmony
   */
  bodyViewProps?: ViewProps
}

/**
 * The root component of the Sheet, containing all of its child components.
 * @zh Sheet 的根组件，包含其所有子组件。
 */
export interface SheetRootProps extends ComponentBasicProps {
  /**
   * The side from which the sheet enters.
   * `bottom` preserves the existing bottom-sheet behavior.
   * `top` provides top-sheet behavior.
   * `left` and `right` provide physical drawer behavior.
   * `start` and `end` provide logical drawer behavior and resolve against `enableRTL`.
   * @defaultValue 'bottom'
   * @zh Sheet 进入的边。`bottom` 保持现有底部弹层行为，`top` 提供顶部弹层行为，`left` 和 `right` 提供物理抽屉方向，`start` 和 `end` 提供逻辑抽屉方向并根据 `enableRTL` 解析。
   */
  side?: SheetSide
  /**
   * Whether the Sheet should use RTL direction.
   * This sets the Sheet viewport direction to `rtl` by default and resolves
   * logical drawer sides in RTL mode.
   * When false, `start` means left and `end` means right.
   * When true, `start` means right and `end` means left.
   * Physical `left` and `right` sides are not affected by `enableRTL`.
   * @defaultValue false
   * @zh Sheet 是否使用 RTL 方向。默认会将 Sheet 视口方向设置为 `rtl`，并以 RTL 模式解析逻辑抽屉方向。为 false 时，`start` 为左侧、`end` 为右侧；为 true 时，`start` 为右侧、`end` 为左侧。物理 `left` 和 `right` 不受 `enableRTL` 影响。
   */
  enableRTL?: boolean
  /**
   * The snap points of the Sheet. Can be pixel numbers, percentages, `'fit'`,
   * or a bounded fit entry `{ fit: { min?, max? } }`.
   * - Numbers are treated as pixel values
   * - Percentages (e.g., '50%') are relative to screen height for `top` / `bottom`,
   *   and relative to screen width for `left` / `right` / `start` / `end`
   * - `'fit'` dynamically resolves to the measured content height for `top` / `bottom`,
   *   and the measured content width for `left` / `right` / `start` / `end`
   * - `{ fit: { min?, max? } }` resolves `'fit'` with main-axis bounds on the total
   *   panel size (including bottom safe-area reserve and `SheetFooter` height)
   * - Bottom `'fit'` is capped at the local viewport height above the bottom gap.
   *   Use scrollable content when the content exceeds that space.
   * @defaultValue ['fit']
   * The index order follows the order of this array.
   * @example snapPoints={['fit', '80%']} // First snap fits content, second is 80% of screen
   * @zh Sheet 的吸附点。可以是像素数值、百分比、`'fit'` 或 `{ fit: { min?, max? } }`。
   * - 数字被视为像素值
   * - 百分比（例如 '50%'）在 `top` / `bottom` 模式下相对于屏幕高度，在 `left` / `right` / `start` / `end` 模式下相对于屏幕宽度
   * - `'fit'` 在 `top` / `bottom` 模式下动态解析为测量的内容高度，在 `left` / `right` / `start` / `end` 模式下动态解析为测量的内容宽度
   * - `{ fit: { min?, max? } }` 为 `'fit'` 指定包含安全区预留与 `SheetFooter` 的整体面板主轴上下限
   * 索引顺序与该数组顺序一致。
   */
  snapPoints?: SheetSnapPoint[]
  /**
   * The initial snap point index.
   * @zh 初始吸附点索引。
   */
  initialSnap?: number
  /**
   * Called when the Sheet settles at a different snap index. During a drag,
   * the Sheet waits for the touch to end, including after a nested scroll handoff.
   * `value` is the resolved snap point in pixels.
   * @zh Sheet 到达不同的吸附档位时触发。拖拽时会等待触摸结束，即使手势已交给嵌套滚动容器。
   * `value` 表示换算后的像素值。
   */
  onSnapChange?: (index: number, value: number) => void
  /**
   * Called on the main thread after a snap target is selected and before the
   * Sheet starts moving to it. `value` is the resolved size in pixels, and
   * `animated` is false when the snap was requested without animation.
   *
   * This fires for drag releases and programmatic snaps, including snaps back
   * to the same point and release after handing off to a nested scroll at the
   * maximum point. It does not fire for opening or closing the Sheet.
   * Resizing an idle 'fit' panel to changed intrinsic content also requests an
   * immediate snap, with `animated` set to false.
   * Use the `main thread` directive in the callback.
   */
  'main-thread:onSnapStart'?: (
    index: number,
    value: number,
    animated: boolean,
  ) => void
  /**
   * Called on the main thread when the user begins dragging the Sheet,
   * including interrupting an active snap or close animation.
   * Use this to freeze or cancel coordinated consumer animations in place.
   * Use the `main thread` directive in the callback.
   * @zh 当用户开始拖拽 Sheet（包括打断正在进行的吸附或关闭动画）时在主线程触发，可用于原地冻结或取消协同动画。
   */
  'main-thread:onDragStart'?: () => void
  /**
   * Called on the main thread whenever the Sheet's main-axis position (visible
   * size in logical pixels) changes during drags or animations.
   * Use the `main thread` directive in the callback.
   * @zh Sheet 主轴位置（逻辑像素可见尺寸）在拖拽或动画过程中变化时在主线程触发。
   */
  'main-thread:onPositionChange'?: (position: number) => void
  /**
   * Called on the main thread when the Sheet transitions between presence states
   * (`'entering'`, `'entered'`, `'exiting'`, `'exited'`), including drag resurrection
   * from `'exiting'` to `'entering'` (emitted before `main-thread:onDragStart`).
   * Use the `main thread` directive in the callback.
   * @zh Sheet 在主线程切换生命周期状态（`'entering'`、`'entered'`、`'exiting'`、`'exited'`）时触发，
   * 包含从 `'exiting'` 拖拽恢复至 `'entering'`（在 `main-thread:onDragStart` 之前触发）。请在回调中使用 `main thread` 指令。
   */
  'main-thread:onPresenceChange'?: (state: SheetPresenceState) => void
  /**
   * The height of the Sheet container (screen height).
   * Used in vertical sheet mode (`top` / `bottom`) for percentage snap points
   * and dismissal calculations.
   * @zh Sheet 容器的高度（屏幕高度）。
   * 在垂直模式（`top` / `bottom`）下，用于计算百分比吸附点和关闭阈值。
   */
  screenHeight?: number
  /**
   * The width of the Sheet container (screen width).
   * Used in horizontal drawer mode (`left` / `right` / `start` / `end`) for percentage snap points
   * and dismissal calculations.
   * @zh Sheet 容器的宽度（屏幕宽度）。在水平抽屉模式（`left` / `right` / `start` / `end`）中用于百分比吸附点和关闭计算。
   */
  screenWidth?: number
  /**
   * The rubber band effect configuration.
   * By default, rubber band over-drag is enabled for vertical sheets
   * (`top` / `bottom`) and disabled for horizontal drawers
   * (`left` / `right` / `start` / `end`).
   * If true, enables default rubber band effect (coefficient 0.5).
   * If false, disables rubber band effect.
   * If number, enables rubber band effect with the specified coefficient.
   * If object, allows specifying coefficient and max distance.
   * Sheet-owned over-drag follows total finger displacement and holds until
   * touch-up or cancellation. Its resistance geometry is sampled when the
   * Sheet acquires the drag. Nested content uses its own native bounce settings
   * after handoff at the maximum snap; this option does not enable content bounce.
   * @zh 橡皮筋效果配置。
   * 默认情况下，垂直 Sheet（`top` / `bottom`）启用橡皮筋效果，水平抽屉（`left` / `right` / `start` / `end`）禁用。
   * 如果为 true，启用默认橡皮筋效果（系数 0.5）。
   * 如果为 false，禁用橡皮筋效果。
   * 如果为数字，启用指定系数的橡皮筋效果。
   * 如果为对象，允许指定系数和最大距离。
   * Sheet 的越界阻尼跟随手指累计位移，在抬手或取消前保持拖拽位置。
   * 阻尼几何参数在 Sheet 接管拖拽时采样。嵌套内容在最大吸附点交接后
   * 使用自身的原生回弹配置；此选项不会启用内容回弹。
   */
  rubberBand?: boolean | number | { coeff?: number, max?: number }
  /**
   * Whether to disable dragging on the Sheet.
   * @zh 是否禁用 Sheet 的拖拽。
   */
  dragDisabled?: boolean
  /**
   * The threshold to dismiss the Sheet.
   * @zh Sheet 关闭的阈值。
   */
  dismissThreshold?: number
  /**
   * Whether to restrict dragging to the handle only.
   * @zh 是否仅允许通过手柄拖拽。
   */
  handleOnly?: boolean
  /**
   * Whether to enable dragging to close the Sheet.
   * If true, dragging from the lowest snap point toward the closed edge will move the sheet linearly and allow dismissal.
   * If false, dragging toward the closed edge will trigger rubber band effect and snap back.
   * A fling toward the open edge returns to an open snap point, even from the dismiss zone.
   * @zh 是否允许拖拽关闭 Sheet。
   * 如果为 true，从最低吸附点向关闭边缘拖动将线性移动并允许关闭。
   * 如果为 false，向关闭边缘拖动将触发橡皮筋效果并回弹。
   * 向展开方向快速滑动时，即使已进入关闭区域，也会回到展开的吸附点。
   * @default true
   */
  enableDragToClose?: boolean
  /**
   * Angle ranges (in degrees) where gestures should be claimed by the Sheet.
   * Each entry is [minAngle, maxAngle]. Gestures within these angle ranges
   * will trigger sheet movement, while gestures outside these ranges are passed through.
   * see https://lynxjs.org/api/elements/built-in/view#consume-slide-event for more
   * @example [[-134, -46],[46, 134]] for claiming vertical gesture
   * @example [[-45, 45],[135, -135]] for claiming horizontal gesture
   * @zh Sheet 主动接管手势的角度范围（单位：度）。
   * 每个条目都是 `[最小角度, 最大角度]`。
   * 落在这些范围内的手势会驱动 Sheet 移动，范围外的手势则继续透传给子组件。
   */
  claimedGestureAngles?: [number, number][]

  /**
   * children
   * @zh 子元素
   * @Android
   * @iOS
   * @Harmony
   * @docTypeFallback ReactNode
   */
  children?: ReactNode
  /**
   * Whether to show the sheet. If this property is set, the sheet will be in controlled mode,
   * meaning the defaultShow property will have no effect. You must control the visibility
   * by updating this prop based on user interactions.
   * @zh 是否显示 Sheet。如果设置此属性，Sheet 将处于受控模式，defaultShow 属性将不生效。
   * 您必须根据用户交互更新此属性来控制可见性。
   * @Android
   * @iOS
   * @Harmony
   */
  show?: boolean
  /**
   * Whether the sheet should be shown by default. Use this for uncontrolled mode.
   * @defaultValue false
   * @Android
   * @iOS
   * @Harmony
   * @zh Sheet 是否默认显示。使用此属性表示 Sheet 处于非受控模式。
   */
  defaultShow?: boolean
  /**
   * Mount the sheet and render its content even when not shown. The sheet remains in closed state.
   * @defaultValue false
   * @Android
   * @iOS
   * @Harmony
   * @zh 即使 Sheet 未显示也挂载并渲染内容。Sheet 仍保持关闭状态。
   */
  forceMount?: boolean
  /**
   * Called when the sheet's visibility is about to change (e.g., backdrop click, swipe dismiss, close button).
   * In controlled mode, use this to update your state. In uncontrolled mode, this is optional.
   * @Android
   * @iOS
   * @Harmony
   * @zh 当 Sheet 可见性即将改变时触发（例如点击背景、滑动关闭、关闭按钮）。
   * 在受控模式下，使用此回调更新状态。在非受控模式下，此回调可选。
   */
  onShowChange?: (open: boolean) => void
  /**
   * Called when the sheet has fully opened and any enter animation has finished.
   * @zh 当 Sheet 完全打开且入场动画结束时触发。
   * @Android
   * @iOS
   * @Harmony
   */
  onOpen?: () => void
  /**
   * Called when the sheet has fully closed and any exit animation has finished.
   * @zh 当 Sheet 完全关闭且退出动画结束时触发。
   * @Android
   * @iOS
   * @Harmony
   */
  onClose?: () => void
}

/**
 * The handle of the Sheet.
 * @zh Sheet 的拖拽手柄。
 */
export interface SheetHandleProps extends ComponentBasicProps {
  /**
   * children
   * @zh 子元素
   * @Android
   * @iOS
   * @Harmony
   */
  children?: ReactNode
}

/**
 * The view container of the Sheet. Can be `x-overlay-ng` or `view`.
 * Controls the Sheet's overlay layer and stacking order.
 * @zh Sheet 的视图容器，可以是 `x-overlay-ng` 或 `view`。
 * 用于控制 Sheet 所在的覆盖层及其层级顺序。
 */
export interface SheetViewProps extends ComponentBasicProps {
  /**
   * id
   * @Android
   * @iOS
   * @Harmony
   * @zh 标识符
   */
  id?: string
  /**
   * children
   * @Android
   * @iOS
   * @Harmony
   * @zh 子元素
   */
  children: ReactNode
  /**
   * If you want to render the Sheet outside of the LynxView, set this property.
   * The values 'spark', 'bullet', and 'bulletPopup' are names of native containers.
   * For example, on TikTok it should be 'spark', and on Douyin it should be 'bullet'.
   * On iOS, this prop can also be any native view controller that should host the Sheet.
   * Use it to place the Sheet in the correct native layer.
   * @Android
   * @iOS
   * @Harmony
   * @docTypeFallback 'spark' | 'bullet' | 'bulletPopup' | (string & {})
   * @zh 如果需要将 Sheet 渲染到 LynxView 外部，请设置此属性。
   * `'spark'`、`'bullet'` 和 `'bulletPopup'` 都是原生容器名称。
   * 例如在 TikTok 中通常应设置为 `'spark'`，在抖音中通常应设置为 `'bullet'`。
   * 在 iOS 上，这个属性也可以是任意一个用于承载 Sheet 的原生视图控制器。
   * 通过它可以将 Sheet 放到正确的原生层级中。
   */
  container?: 'spark' | 'bullet' | 'bulletPopup' | (string & {})
  /**
   * Only works when the 'container' is set to non-empty string. Adjust nearby elements display level.
   * @Android
   * @iOS
   * @Harmony
   * @zh 仅当 `container` 为非空字符串时生效。
   * 用于调整周边元素的显示层级。
   */
  overlayLevel?: 1 | 2 | 3 | 4
  /**
   * Additional props that will be passed through to the underlying element.
   * @zh 会透传到底层元素的额外属性。
   * @Android
   * @iOS
   * @Harmony
   */
  nativeProps?: OverlayViewProps['overlayViewProps']
}
