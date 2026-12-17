// Copyright 2026 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.
// Copyright 2025 The Lynx Authors. All rights reserved.
// Licensed under the Apache License Version 2.0 that can be found in the
// LICENSE file in the root directory of this source tree.

import type { ReactNode } from '@lynx-js/react'

import type { ComponentBasicProps } from '@lynx-js/lynx-ui-common'
import type {
  PopoverArrowProps,
  PopoverContentProps,
  PopoverMotionContentProps,
  PopoverOverlayProps,
  PopoverPositionerProps,
} from '@lynx-js/lynx-ui-popover'
import type { PresenceUIVariants } from '@lynx-js/lynx-ui-presence'

/**
 * The root component of the Tooltip, containing all of its child components.
 * @zh 工具提示的根组件，包含其所有子组件。
 */
export interface TooltipRootProps {
  /**
   * Controls whether the tooltip is visible.
   * @Android
   * @iOS
   * @Harmony
   * @zh 如果为 true 则显示工具提示
   */
  show: boolean
  /**
   * Enable RTL positioning. For top and bottom placements, `start` aligns the right edges,
   * `end` aligns the left edges, and positive cross-axis offsets move left.
   * CSS controls the content direction.
   * @defaultValue false
   * @Android
   * @iOS
   * @Harmony
   * @zh 开启 RTL 定位。提示在上方或下方时，`start` 对齐右边缘，`end` 对齐左边缘，正的横向偏移量使提示向左移动。内容方向由 CSS 控制。
   */
  enableRTL?: boolean
  /**
   * The trigger and positioned content.
   * @Android
   * @iOS
   * @Harmony
   * @zh 子组件
   */
  children?: ReactNode
  /**
   * Called after the tooltip closes.
   * @Android
   * @iOS
   * @Harmony
   * @zh 当弹出框关闭时触发
   */
  onClose?: () => void
  /**
   * Called after the tooltip opens.
   * @Android
   * @iOS
   * @Harmony
   * @zh 当弹出框显示时触发
   */
  onOpen?: () => void
  /**
   * Enables positioning debug logs.
   * @defaultValue false
   * @Android
   * @iOS
   * @Harmony
   * @zh 显示调试日志，发现问题时开启。
   */
  debugLog?: boolean
}

/**
 * The arrow of the Tooltip.
 * @zh 工具提示的箭头。
 */
export interface TooltipArrowProps extends PopoverArrowProps {}

/**
 * Configures the container and stacking order of the tooltip.
 * @zh 配置工具提示的容器和层叠顺序。
 */
export interface TooltipOverlayProps extends PopoverOverlayProps {}

/**
 * Measures the anchor for the positioned tooltip. The child control owns the interaction.
 * @zh 测量工具提示的锚点。交互由子组件处理。
 */
export interface TooltipTriggerProps extends ComponentBasicProps {
  /**
   * children
   * @Android
   * @iOS
   * @Harmony
   * @zh 子组件
   */
  children?: ReactNode
  /**
   * Enables transition classes such as ui-entering and ui-leaving.
   * @Android
   * @iOS
   * @Harmony
   * @zh 启用 ui-entering 和 ui-leaving 等过渡样式类。
   */
  transition?: boolean
}

/**
 * The content displayed when the Tooltip is open.
 * @zh 工具提示打开时显示的内容。
 */
export interface TooltipContentProps extends PopoverContentProps {}

/**
 * Positions Tooltip content relative to its trigger.
 * @zh 相对于触发元素定位工具提示内容。
 */
export interface TooltipPositionerProps extends PopoverPositionerProps {
  /**
   * Use `size` to limit the hint's width and height to the available space, or `shift` to move the hint within the viewport. Both adjustments are opt-in.
   * @zh 使用 `size` 根据可用空间限制提示的宽度和高度，或使用 `shift` 将提示移到视口内。两种调整均需显式启用。
   * @Android
   * @iOS
   * @Harmony
   */
  autoAdjust?: PopoverPositionerProps['autoAdjust']
}

/**
 * Tooltip content with Motion-driven entry and exit transitions.
 * @zh 支持 Motion 进场和退场动画的工具提示内容。
 */
export interface TooltipMotionContentProps extends PopoverMotionContentProps {}

/**
 * Presence states exposed by TooltipArrow.
 * @zh TooltipArrow 暴露的显示状态。
 */
export interface TooltipArrowUIVariants extends PresenceUIVariants {}

/**
 * Presence states exposed by TooltipContent.
 * @zh TooltipContent 暴露的显示状态。
 */
export interface TooltipContentUIVariants extends PresenceUIVariants {}

/**
 * Presence states exposed by TooltipMotionContent.
 * @zh TooltipMotionContent 暴露的显示状态。
 */
export interface TooltipMotionContentUIVariants extends PresenceUIVariants {}

/**
 * Presence states exposed by TooltipPositioner.
 * @zh TooltipPositioner 暴露的显示状态。
 */
export interface TooltipPositionerUIVariants extends PresenceUIVariants {}

/**
 * Presence states exposed by TooltipTrigger.
 * @zh TooltipTrigger 暴露的显示状态。
 */
export interface TooltipTriggerUIVariants extends PresenceUIVariants {}
